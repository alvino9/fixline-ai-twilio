const CATEGORIES = [
  {
    id: "plumbing",
    label: "plumbing",
    keywords: ["pipe", "leak", "water", "flood", "drain", "toilet", "sink", "faucet", "burst", "sewer"],
  },
  {
    id: "electrical",
    label: "electrical",
    keywords: ["power", "outlet", "spark", "breaker", "wire", "electric", "light", "socket", "shock"],
  },
  {
    id: "hvac",
    label: "heating or cooling",
    keywords: ["heat", "heater", "furnace", "air conditioner", "ac ", "cooling", "thermostat", "hvac"],
  },
  {
    id: "locksmith",
    label: "locksmith",
    keywords: ["locked", "lock", "key", "door", "deadbolt"],
  },
  {
    id: "appliance",
    label: "appliance repair",
    keywords: ["fridge", "refrigerator", "washer", "dryer", "oven", "stove", "dishwasher", "appliance"],
  },
];

const EMERGENCY_WORDS = ["gas smell", "smell gas", "fire", "smoke", "carbon monoxide", "sparking badly", "electrical fire"];
const URGENT_WORDS = ["burst", "flooding", "flood", "sparking", "no heat", "locked out", "urgent", "emergency", "right now", "asap"];

function clean(text) {
  return String(text ?? "").trim();
}

function lower(text) {
  return clean(text).toLowerCase();
}

function detectCategory(text) {
  const value = ` ${lower(text)} `;
  return CATEGORIES.find((category) => category.keywords.some((keyword) => value.includes(keyword))) ?? null;
}

function isEmergency(text) {
  const value = lower(text);
  return EMERGENCY_WORDS.some((word) => value.includes(word));
}

function isUrgent(text) {
  const value = lower(text);
  return URGENT_WORDS.some((word) => value.includes(word));
}

function isYes(text) {
  return /^(yes|yeah|yep|correct|right|confirm|ok|okay|sure)\b/i.test(clean(text));
}

function isNo(text) {
  return /^(no|nope|wrong|incorrect|not right|change)\b/i.test(clean(text));
}

export function createSession({ callSid = "local", from = "", to = "" } = {}) {
  return {
    callSid,
    from,
    to,
    step: "issue",
    done: false,
    handoff: false,
    ticket: {
      id: null,
      category: null,
      categoryLabel: null,
      issue: "",
      urgency: null,
      location: "",
      preferredTime: "",
      name: "",
      callbackNumber: from,
    },
    history: [],
  };
}

export function greeting() {
  return "Hi, this is FixLine AI. I can book a home-service technician in about a minute. What problem are you having today?";
}

function finish(session) {
  const suffix = String(session.callSid || "local").replace(/[^a-z0-9]/gi, "").slice(-6).toUpperCase() || "LOCAL";
  session.ticket.id = `FL-${suffix}`;
  session.done = true;
  session.step = "done";
  return {
    reply: `Done. Your ticket is ${session.ticket.id}. A ${session.ticket.categoryLabel} technician will be dispatched for ${session.ticket.preferredTime} in ${session.ticket.location}. We will call ${session.ticket.callbackNumber || "your number"} if anything changes. Thanks for calling FixLine AI.`,
    done: true,
    ticket: session.ticket,
  };
}

function summary(session) {
  const t = session.ticket;
  return `Let me confirm: ${t.name}, ${t.categoryLabel}, ${t.urgency} priority, location ${t.location}, preferred time ${t.preferredTime}. Should I create this ticket?`;
}

export function handleDtmf(session, digit) {
  const key = clean(digit);
  if (key === "9") {
    session.handoff = true;
    session.done = true;
    session.step = "handoff";
    return {
      reply: "No problem. I will mark this call for a human dispatcher to follow up. Please stay on the line if this is an emergency, or call your local emergency number for fire, gas, or immediate danger.",
      done: true,
      ticket: session.ticket,
    };
  }
  if (key === "1") {
    session.ticket.urgency = "urgent";
    if (session.step === "urgency") session.step = "location";
    return { reply: "Marked as urgent. What ZIP code or neighborhood should the technician go to?", done: false, ticket: session.ticket };
  }
  if (key === "2") {
    session.ticket.urgency = "scheduled";
    if (session.step === "urgency") session.step = "location";
    return { reply: "Marked as scheduled. What ZIP code or neighborhood should the technician go to?", done: false, ticket: session.ticket };
  }
  return { reply: "I did not recognize that key. You can keep speaking, press 1 for urgent, 2 for scheduled, or 9 for a human dispatcher.", done: false, ticket: session.ticket };
}

export function handleUtterance(session, rawText) {
  const text = clean(rawText);
  session.history.push({ role: "caller", text });

  if (!text) {
    return { reply: "Sorry, I did not catch that. Could you say it once more?", done: false, ticket: session.ticket };
  }

  if (isEmergency(text)) {
    session.done = true;
    session.step = "emergency";
    return {
      reply: "That sounds dangerous. Please leave the area if you can and call your local emergency number now. I will not book a normal repair ticket for a fire, gas, smoke, or carbon monoxide emergency.",
      done: true,
      ticket: session.ticket,
    };
  }

  if (session.done) {
    return { reply: "This call is already complete. Thanks for calling FixLine AI.", done: true, ticket: session.ticket };
  }

  if (session.step === "issue") {
    const category = detectCategory(text);
    session.ticket.issue = text;
    if (!category) {
      return {
        reply: "I can help with plumbing, electrical, heating or cooling, locksmith, and appliance repair. Which of those is closest to your problem?",
        done: false,
        ticket: session.ticket,
      };
    }
    session.ticket.category = category.id;
    session.ticket.categoryLabel = category.label;
    if (isUrgent(text)) {
      session.ticket.urgency = "urgent";
      session.step = "location";
      return { reply: `That sounds urgent. I will prioritize ${category.label}. What ZIP code or neighborhood should the technician go to?`, done: false, ticket: session.ticket };
    }
    session.step = "urgency";
    return { reply: `Got it, ${category.label}. Is this urgent today, or should I schedule it? You can also press 1 for urgent or 2 for scheduled.`, done: false, ticket: session.ticket };
  }

  if (session.step === "urgency") {
    session.ticket.urgency = isUrgent(text) || /\btoday\b/i.test(text) ? "urgent" : "scheduled";
    session.step = "location";
    return { reply: "What ZIP code or neighborhood should the technician go to?", done: false, ticket: session.ticket };
  }

  if (session.step === "location") {
    if (text.length < 3) {
      return { reply: "Please say a ZIP code or neighborhood name so I can route the technician.", done: false, ticket: session.ticket };
    }
    session.ticket.location = text;
    session.step = "time";
    return { reply: "What day and time works best for the visit?", done: false, ticket: session.ticket };
  }

  if (session.step === "time") {
    session.ticket.preferredTime = text;
    session.step = "name";
    return { reply: "What name should I put on the ticket?", done: false, ticket: session.ticket };
  }

  if (session.step === "name") {
    session.ticket.name = text.replace(/^(my name is|i am|this is)\s+/i, "");
    session.step = "confirm";
    return { reply: summary(session), done: false, ticket: session.ticket };
  }

  if (session.step === "confirm") {
    if (isYes(text)) return finish(session);
    if (isNo(text)) {
      const keep = { callbackNumber: session.ticket.callbackNumber };
      session.ticket = { id: null, category: null, categoryLabel: null, issue: "", urgency: null, location: "", preferredTime: "", name: "", ...keep };
      session.step = "issue";
      return { reply: "No problem, let us restart. What problem are you having today?", done: false, ticket: session.ticket };
    }
    return { reply: "Please say yes to create the ticket, or no to restart.", done: false, ticket: session.ticket };
  }

  return { reply: greeting(), done: false, ticket: session.ticket };
}
