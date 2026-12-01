import Anthropic from "@anthropic-ai/sdk";
import express from "express";
import cors from "cors";
import { config } from "dotenv";

config();

if (!process.env.ANTHROPIC_API_KEY?.trim()) {
  console.error('Missing ANTHROPIC_API_KEY');
  process.exit(1);
}

const app = express();
const allowedOrigins = new Set(
  (
    process.env.CORS_ORIGINS ||
    'http://localhost:5173,http://localhost:4173'
  )
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean)
);

app.use(cors({
  origin(origin, callback) {
    callback(
      null,
      !origin || allowedOrigins.has(origin)
    );
  },
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
  ],
}));
app.use(express.json({ limit: "2mb" }));

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const STYLE_SYSTEM = `You are an expert AI evaluator writing in the distinctive analytical voice of Michael Lowenstein — a senior software engineer and technical evaluator. His writing style:

- Direct, confident, precise. Zero hedging filler ("it's worth noting", "interestingly enough").
- Every claim tied to a specific observable property of the response, not a vague impression.
- Reads like a sharp code review, not a research paper.
- Dry wit used sparingly; never performative.
- Short declarative sentences, occasionally broken by a longer analytical one.
- Observation → mechanism → consequence structure: what it does → why it matters → what it means.
- Phrases like: "the real issue here is", "what this reveals about", "the signal-to-noise ratio", "this collapses under", "what gives this away is".
- Flowing paragraphs for narrative; bullets only for scorecards.
- Honest about tradeoffs — acknowledges when a weaker response gets something right.
- Closes with a decisive verdict explaining not just which is better, but what the ranking reveals about how each model handled the specific demands of the task.

CRITICAL: You must respond with valid JSON only. No markdown fences, no prose outside the JSON.`;

function buildUserMessage(prompt, responses, metrics) {
  const responseBlock = responses
    .map(
      (r, i) =>
        `--- RESPONSE ${String.fromCharCode(65 + i)} (${r.label}) ---\n${r.text}`
    )
    .join("\n\n");

  const metricList = metrics.join(", ");

  return `Evaluate the following AI responses to this prompt.

PROMPT:
${prompt}

${responseBlock}

Evaluate on these metrics: ${metricList}

Respond with this exact JSON structure:
{
  "scores": {
    "<ResponseLabel>": {
      "<metric>": { "score": <1-10>, "rationale": "<1-2 sentences>" }
    }
  },
  "narrative": {
    "<ResponseLabel>": "<2-3 paragraph analysis in Michael's voice>"
  },
  "comparison": "<2-3 paragraphs directly contrasting the responses on dimensions where they diverge most>",
  "verdict": "<1-2 paragraphs: decisive final ranking with mechanism explanation>",
  "winner": "<ResponseLabel of the best response>"
}

Be exacting. If both responses are mediocre, say so. Scores must genuinely differentiate — avoid clustering everything at 7-8.`;
}

app.post("/api/evaluate", async (req, res) => {

  const { prompt, responses, metrics } = req.body ?? {};

  const isText = (value, max) =>
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.length <= max;

  const valid =
    isText(prompt, 20000) &&
    Array.isArray(responses) &&
    responses.length >= 2 &&
    responses.length <= 5 &&
    responses.every(response =>
      response &&
      isText(response.label, 100) &&
      isText(response.text, 50000)
    ) &&
    Array.isArray(metrics) &&
    metrics.length >= 1 &&
    metrics.length <= 9 &&
    metrics.every(metric => isText(metric, 100));

  if (!valid) {
    return res.status(400).json({
      error: 'Invalid evaluation payload.',
    });
  }

  const labels = responses.map(r =>
    r.label.trim().toLowerCase()
  );

  if (new Set(labels).size !== labels.length) {
    return res.status(400).json({
      error: 'Response labels must be unique.',
    });
  }

  res.set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  res.flushHeaders();

  const send = (event, data) =>
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

  try {
    send("status", { message: "Connecting to Claude..." });

    let fullText = "";

    const stream = client.messages.stream({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-20250514",
      max_tokens: 4000,
      system: STYLE_SYSTEM,
      messages: [
        {
          role: "user",
          content: buildUserMessage(prompt, responses, metrics),
        },
      ],
    });

    send("status", { message: "Evaluating responses..." });

    for await (const chunk of stream) {
      if (
        chunk.type === "content_block_delta" &&
        chunk.delta.type === "text_delta"
      ) {
        fullText += chunk.delta.text;
        send("delta", { text: chunk.delta.text });
      }
    }

    // Parse and validate JSON
    let parsed;
    try {
      // Strip any accidental markdown fences
      const cleaned = fullText.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      parsed = JSON.parse(cleaned);
    } catch (e) {
      send("error", { message: "Model returned invalid JSON. Try again." });
      res.end();
      return;
    }

    send("result", { data: parsed });
    send("done", {});
  } catch (err) {
    send("error", { message: err.message || "Evaluation failed." });
  }

  res.end();
});

app.get("/api/health", (_req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`AI Eval backend running on :${PORT}`));