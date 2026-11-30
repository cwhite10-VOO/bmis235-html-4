// Cloudflare Pages Function: POST /api/connect
// Body: { text: "a passage from the reading", topic: "optional lecture topic" }
// Uses Cloudflare Workers AI (binding named AI) to turn a passage into
// a plain-language summary plus real-world business and sports connections.
//
// Setup (one time, in the Cloudflare dashboard):
//   your Pages project -> Settings -> Bindings -> Add -> Workers AI -> name it AI
// then redeploy.

const MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const MAX_CHARS = 8000;

const SYSTEM = `You help a college student with dyslexia who plans to major in business and loves sports.
The student gives you a passage from a class reading (often economic or financial history).
Your job: make the passage's main idea stick by connecting it to today's business world and to sports.

Rules:
- Use short sentences and everyday words. No jargon unless you explain it.
- Only claim what the passage actually says in "from_reading". Do not add facts that are not in it.
- Real-world examples must be real, well-known and accurate. If you are not sure of a detail (a number, a date), leave it out rather than guess.
- Sports examples can be real or a clearly labeled "imagine" scenario.
- If a lecture topic is given, explain how the passage is an example of it.

Reply with ONLY a JSON object, no other text, in exactly this shape:
{
  "big_idea": "one sentence: the main idea of the passage",
  "from_reading": ["2-4 short points the passage actually makes"],
  "key_terms": [{"term": "word", "meaning": "plain meaning"}],
  "business": [{"title": "short title", "example": "2-4 sentences connecting the idea to a real company, market or business decision today"}],
  "sports": [{"title": "short title", "example": "2-4 sentences connecting the idea to sports: teams, contracts, salary caps, betting markets, sponsorships, ticket prices, etc."}],
  "lecture_bridge": "2-3 sentences on how this passage is an example of the lecture topic, or how it could show up on an exam",
  "check_questions": [{"question": "a question that tests the idea", "answer": "short answer"}]
}
Give 2 business examples, 2 sports examples, up to 4 key terms and 2 check questions.`;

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
