# FixLine AI — Twilio Voice AI Hackathon 2027

FixLine AI is a real-time phone agent for home-service dispatch. A caller dials a Twilio number, describes a problem, and the agent triages the job, collects location and preferred time, confirms the details, and creates a dispatch ticket.

The project is built for the Twilio Voice AI Hackathon 2027 requirement that judges can test the agent by phone. It uses Twilio ConversationRelay: Twilio handles speech-to-text, text-to-speech, interruption, and DTMF events, while this server runs the conversation over a WebSocket.

## What the agent does

- Greets the caller and asks what problem they have.
- Classifies plumbing, electrical, heating/cooling, locksmith, and appliance repair.
- Detects urgent language such as burst pipes, flooding, sparking, no heat, or lockouts.
- Stops normal booking for dangerous emergencies such as gas smell, fire, smoke, or carbon monoxide and tells the caller to contact local emergency services.
- Collects ZIP/neighborhood, preferred visit time, and caller name.
- Reads back a confirmation summary before creating the ticket.
- Supports DTMF shortcuts: `1` urgent, `2` scheduled, `9` human dispatcher.
- Returns a ticket ID and final summary at the end of the call.

The conversation core is deterministic and dependency-light so the demo works without a paid LLM API. A future version can add an LLM adapter for open-ended phrasing, but the submitted prototype does not require one.

## Architecture

```text
Caller -> Twilio phone number -> POST /twiml -> <Connect><ConversationRelay>
       -> WSS /relay -> FixLine state machine -> text tokens -> Twilio TTS -> Caller
```

Files:

- `src/server.js` — HTTP TwiML webhook, health check, and ConversationRelay WebSocket server.
- `src/agent.js` — conversation state machine and ticket logic.
- `src/twiml.js` — ConversationRelay TwiML builder.
- `src/simulate.js` — local text simulator for testing without Twilio.
- `test/agent.test.js` — Node test coverage for booking, emergency stop, and DTMF handoff.
- `DEMO_SCRIPT.md` — under-3-minute Devpost demo script.

## Run locally

Requirements: Node.js 20+.

```bash
npm install
npm test
npm run simulate
```

Simulator example:

```text
Caller: My kitchen pipe burst and water is flooding
Caller: 90210
Caller: today at 4 pm
Caller: My name is Alex
Caller: yes
```

Start the server:

```bash
npm start
```

Local endpoints:

- `GET /health`
- `GET` or `POST /twiml`
- `WSS /relay`

## Twilio setup

No Twilio credentials are committed in this repo. Copy `.env.example` to `.env` for local notes if needed; the prototype server itself only needs `PORT`, `PUBLIC_BASE_URL`, and `PUBLIC_WSS_URL`.

To make the agent callable:

1. Create or use a Twilio account.
2. Request the hackathon promo code early if ConversationRelay is not available on the trial account.
3. Deploy this server to a public HTTPS host that supports WebSockets, or expose it with a tunnel for a short test.
4. Set `PUBLIC_WSS_URL=wss://YOUR_HOST/relay` if the host sits behind a proxy that does not preserve the public host header.
5. Buy or assign a Twilio voice number only when the account/promo path is ready.
6. Set the number's Voice webhook to `https://YOUR_HOST/twiml` with HTTP POST.
7. Call the number and run the demo script in `DEMO_SCRIPT.md`.

Do not commit Twilio Account SIDs, auth tokens, phone numbers purchased for judging, or promo codes.

## Devpost submission checklist

- Public open-source repo URL.
- Project description in English.
- Demo video under 3 minutes.
- Phone number judges can call, or a judge-triggered outbound-call path if the final rules allow that instead.
- Confirm the number stays active during judging.
- Test the exact call flow from a different phone before submitting.

## Safety notes

FixLine AI is a dispatch intake agent, not an emergency service. It explicitly refuses normal booking for fire, gas, smoke, carbon monoxide, and similar danger signals, and tells the caller to contact local emergency services.
