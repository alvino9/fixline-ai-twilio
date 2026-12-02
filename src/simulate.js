import readline from "node:readline";
import { createSession, greeting, handleDtmf, handleUtterance } from "./agent.js";

const session = createSession({ callSid: "CA_LOCAL_DEMO", from: "+15550001111", to: "+15550002222" });
console.log(`Agent: ${greeting()}`);
console.log("Type caller replies. Use dtmf:1, dtmf:2, or dtmf:9 for keypad tests. Ctrl+C to stop.");

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: "Caller: " });
rl.prompt();

rl.on("line", (line) => {
  const text = line.trim();
  const result = text.toLowerCase().startsWith("dtmf:")
    ? handleDtmf(session, text.slice(5))
    : handleUtterance(session, text);
  console.log(`Agent: ${result.reply}`);
  if (result.done) {
    console.log("Ticket:", JSON.stringify(result.ticket, null, 2));
    rl.close();
    return;
  }
  rl.prompt();
});
