import http from "node:http";
import { WebSocketServer } from "ws";
import { createSession, handleDtmf, handleUtterance } from "./agent.js";
import { conversationRelayTwiml } from "./twiml.js";

const port = Number(process.env.PORT || 8080);
const publicBaseUrl = process.env.PUBLIC_BASE_URL || "";
const publicWssUrl = process.env.PUBLIC_WSS_URL || "";

function relayUrlFor(req) {
  if (publicWssUrl) return publicWssUrl;
  const host = req.headers["x-forwarded-host"] || req.headers.host || `localhost:${port}`;
  return `wss://${host}/relay`;
}

function sendText(ws, token, last = true) {
  ws.send(JSON.stringify({ type: "text", token, last }));
}

function sendEnd(ws) {
  ws.send(JSON.stringify({ type: "end" }));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

  if (url.pathname === "/health") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true, service: "fixline-ai", publicBaseUrlConfigured: Boolean(publicBaseUrl) }));
    return;
  }

  if (url.pathname === "/twiml") {
    res.writeHead(200, { "content-type": "text/xml; charset=utf-8" });
    res.end(conversationRelayTwiml({ relayUrl: relayUrlFor(req) }));
    return;
  }

  res.writeHead(404, { "content-type": "application/json" });
  res.end(JSON.stringify({ error: "not_found" }));
});

const wss = new WebSocketServer({ server, path: "/relay" });

wss.on("connection", (ws) => {
  let session = createSession();

  ws.on("message", (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      sendText(ws, "Sorry, I had trouble hearing that. Could you repeat it?");
      return;
    }

    if (msg.type === "setup") {
      session = createSession({ callSid: msg.callSid || "unknown", from: msg.from || "", to: msg.to || "" });
      return;
    }

    if (msg.type === "prompt") {
      if (msg.last === false) return;
      const result = handleUtterance(session, msg.voicePrompt || "");
      sendText(ws, result.reply, true);
      if (result.done) sendEnd(ws);
      return;
    }

    if (msg.type === "dtmf") {
      const result = handleDtmf(session, msg.digit || "");
      sendText(ws, result.reply, true);
      if (result.done) sendEnd(ws);
      return;
    }

    if (msg.type === "interrupt") {
      return;
    }

    if (msg.type === "error") {
      console.error("ConversationRelay error", msg);
    }
  });
});

server.listen(port, () => {
  console.log(`FixLine AI listening on http://localhost:${port}`);
  console.log(`TwiML webhook: http://localhost:${port}/twiml`);
  console.log(`ConversationRelay WebSocket path: /relay`);
});
