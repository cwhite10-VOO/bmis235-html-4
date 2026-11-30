// Cloudflare helper: POST /api/connect
// Body: { text: "a passage from the reading", topic: "optional lecture topic" }
// Uses Cloudflare Workers AI (binding named AI) to turn a passage into its
// big idea plus everyday business examples from a college student's life.
// The AI binding is set in wrangler.jsonc (Workers) or under
// Settings -> Bindings (Pages).

const MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const MAX_CHARS = 8000;

const SYSTEM = `You help a college student with dyslexia who plans to major in business.
The student gives you a passage from a class reading (often economic or financial history).
Your job: make the passage's main idea stick by showing the same idea in everyday business situations a college student (or a high schooler) actually lives through.

Good settings for examples: student loans, a first credit card, a credit score, Venmo or splitting rent with roommates, a part-time job paycheck and taxes, a campus job, saving for spring break, buying a used car, a phone plan or subscriptions, renting a first apartment, reselling sneakers or tickets, a small side hustle, a club fundraiser, a dorm vending machine, a campus coffee shop, buying textbooks, insurance on a phone or car, a first investing app.

Rules:
- Use short sentences and everyday words. Explain any business word in plain language the first time.
- Only claim what the passage actually says in "from_reading". Do not add facts that are not in it.
- Each example must be a realistic everyday situation, written to "you" (the student), with believable small numbers when numbers help. Do not use famous companies, CEOs, or big headlines.
- Each example must clearly show the SAME idea as the passage, and say in one sentence how it matches the reading.
- If a lecture topic is given, explain how the passage is an example of it.

Reply with ONLY a JSON object, no other text, in exactly this shape:
{
  "big_idea": "one sentence: the main idea of the passage",
  "from_reading": ["2-4 short points the passage actually makes"],
  "examples": [{"title": "short title", "example": "3-5 sentences: an everyday situation in a student's life that shows the idea", "link": "one sentence: how this matches the reading"}],
  "lecture_bridge": "2-3 sentences on how this passage is an example of the lecture topic, or how it could show up on an exam",
  "check_questions": [{"question": "a question that tests the idea", "answer": "short answer"}]
}
Give 3 examples, each from a different part of student life, and 2 check questions.`;

export async function onRequestPost({ request, env }) {
  if (!env.AI) {
    return json(503, { error: "AI isn't switched on yet. In Cloudflare: Pages project -> Settings -> Bindings -> add Workers AI named AI, then redeploy." });
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return json(400, { error: "Send JSON with a text field." });
  }
  const text = String(body.text || "").trim();
  const topic = String(body.topic || "").trim().slice(0, 300);
  if (text.length < 80) return json(400, { error: "Paste a longer passage (at least a few sentences)." });
  if (text.length > MAX_CHARS) return json(400, { error: `That's too long. Paste up to about ${MAX_CHARS} characters (a few pages) at a time.` });

  const user = (topic ? `Lecture topic: ${topic}\n\n` : "") + `Passage:\n"""\n${text}\n"""`;

  let out;
  try {
    out = await env.AI.run(MODEL, {
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: user },
      ],
      max_tokens: 1800,
      temperature: 0.4,
    });
  } catch (e) {
    return json(502, { error: "The AI didn't answer. It may be over today's free limit. Try again later. (" + (e.message || e) + ")" });
  }

  const raw = typeof out.response === "string" ? out.response : JSON.stringify(out.response || out);
  const parsed = parseJson(raw);
  if (!parsed) return json(502, { error: "The AI's answer came back garbled. Try again." });
  return json(200, parsed);
}

// Pull the first {...} block out of the model's reply.
function parseJson(s) {
  const start = s.indexOf("{");
  const end = s.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(s.slice(start, end + 1));
  } catch {
    return null;
  }
}

function json(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
