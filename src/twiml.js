import { greeting } from "./agent.js";

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function conversationRelayTwiml({ relayUrl }) {
  const url = escapeXml(relayUrl);
  const welcome = escapeXml(greeting());
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Connect>
    <ConversationRelay url="${url}" language="en-US" transcriptionProvider="google" speechModel="telephony" dtmfDetection="true" interruptible="true" welcomeGreeting="${welcome}" />
  </Connect>
</Response>`;
}
