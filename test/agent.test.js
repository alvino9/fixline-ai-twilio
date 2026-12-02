import test from "node:test";
import assert from "node:assert/strict";
import { createSession, handleDtmf, handleUtterance } from "../src/agent.js";

test("books an urgent plumbing ticket end to end", () => {
  const session = createSession({ callSid: "CA123456", from: "+15551234567" });
  let result = handleUtterance(session, "My kitchen pipe burst and water is flooding");
  assert.match(result.reply, /urgent/i);
  result = handleUtterance(session, "90210");
  assert.match(result.reply, /day and time/i);
  result = handleUtterance(session, "today at 4 pm");
  assert.match(result.reply, /name/i);
  result = handleUtterance(session, "My name is Alex");
  assert.match(result.reply, /confirm/i);
  result = handleUtterance(session, "yes");
  assert.equal(result.done, true);
  assert.equal(result.ticket.category, "plumbing");
  assert.equal(result.ticket.urgency, "urgent");
  assert.equal(result.ticket.name, "Alex");
});

test("emergency language stops normal booking", () => {
  const session = createSession({ callSid: "CA999999" });
  const result = handleUtterance(session, "I smell gas near the stove");
  assert.equal(result.done, true);
  assert.match(result.reply, /emergency number/i);
});

test("dtmf 9 requests human handoff", () => {
  const session = createSession({ callSid: "CA111111" });
  const result = handleDtmf(session, "9");
  assert.equal(result.done, true);
  assert.match(result.reply, /human dispatcher/i);
});
