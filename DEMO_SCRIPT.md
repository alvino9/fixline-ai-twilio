# Demo Script — FixLine AI (under 3 minutes)

## 0:00–0:20 — Problem

"Small home-service companies miss jobs when nobody answers the phone. FixLine AI answers instantly, triages the problem, and creates a dispatch ticket by voice."

Show the repo README and the architecture line: caller -> Twilio number -> ConversationRelay -> WebSocket agent -> ticket.

## 0:20–1:35 — Live call: urgent plumbing

Call the Twilio number.

Agent: "Hi, this is FixLine AI. I can book a home-service technician in about a minute. What problem are you having today?"

Caller: "My kitchen pipe burst and water is flooding."

Agent should mark it urgent and ask for ZIP or neighborhood.

Caller: "90210."

Caller: "Today at 4 pm."

Caller: "My name is Alex."

Agent reads the confirmation summary.

Caller: "Yes."

Agent returns a ticket ID.

## 1:35–2:10 — DTMF and handoff

Start a second short call or show the simulator.

- Press `1` to mark urgent.
- Press `9` to request a human dispatcher.

Say: "The agent supports keypad shortcuts for noisy environments and callers who prefer not to speak every answer."

## 2:10–2:40 — Safety behavior

Show the simulator or a call snippet:

Caller: "I smell gas near the stove."

Agent stops normal booking and tells the caller to contact local emergency services.

Say: "FixLine is intake, not an emergency service, so dangerous calls are routed away from normal booking."

## 2:40–3:00 — Close

"FixLine AI turns a missed call into a structured dispatch ticket in about a minute. The repo includes the ConversationRelay server, local simulator, tests, and setup instructions. Judges can call the submitted number and run the same flow."

End on the ticket summary and repo URL.
