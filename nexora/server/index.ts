import { createServer } from "node:http";

const port = Number(process.env.PORT || 8787);
const primaryUrl = process.env.NEXORA_OMNIROUTE_BASE_URL;
const primaryKey = process.env.NEXORA_OMNIROUTE_API_KEY;
const fallbackUrl = process.env.NEXORA_FREELLMAPI_BASE_URL;
const fallbackKey = process.env.NEXORA_FREELLMAPI_API_KEY;
const model = process.env.NEXORA_DEFAULT_MODEL || "auto";

async function provider(baseUrl: string, key: string, message: string) {
  const response = await fetch(baseUrl.replace(/\/+$/, "") + "/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({ model, messages: [{ role: "user", content: message }] }),
    signal: AbortSignal.timeout(45000)
  });
  if (!response.ok) throw Object.assign(new Error(`Provider HTTP ${response.status}`), { status: response.status });
  const data = await response.json() as any;
  return data.choices?.[0]?.message?.content ?? "Provider returned an empty response.";
}

const server = createServer(async (req, res) => {
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("access-control-allow-origin", process.env.NEXORA_ALLOWED_ORIGIN || "http://localhost:5173");
  res.setHeader("access-control-allow-methods", "GET,POST,OPTIONS");
  res.setHeader("access-control-allow-headers", "content-type,authorization");
  if (req.method === "OPTIONS") { res.writeHead(204).end(); return; }
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200).end(JSON.stringify({ ok: true, service: "nexora-api", providers: { primary: !!(primaryUrl && primaryKey), fallback: !!(fallbackUrl && fallbackKey) } }));
    return;
  }
  if (req.method !== "POST" || req.url !== "/api/chat") {
    res.writeHead(404).end(JSON.stringify({ error: "Not found" })); return;
  }
  let raw = "";
  for await (const chunk of req) raw += chunk;
  if (raw.length > 100_000) { res.writeHead(413).end(JSON.stringify({ error: "Request too large" })); return; }
  let body: any;
  try { body = JSON.parse(raw); } catch { res.writeHead(400).end(JSON.stringify({ error: "Invalid JSON" })); return; }
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message || message.length > 20_000) { res.writeHead(400).end(JSON.stringify({ error: "Message must be 1–20000 characters" })); return; }
  try {
    if (!primaryUrl || !primaryKey) throw new Error("Primary provider is not configured");
    const reply = await provider(primaryUrl, primaryKey, message);
    res.writeHead(200).end(JSON.stringify({ reply, provider: "omniroute" }));
  } catch (primaryError: any) {
    if (primaryError.status && primaryError.status >= 400 && primaryError.status < 500) {
      res.writeHead(502).end(JSON.stringify({ error: "Primary provider rejected the request" })); return;
    }
    try {
      if (!fallbackUrl || !fallbackKey) throw new Error("Fallback provider is not configured");
      const reply = await provider(fallbackUrl, fallbackKey, message);
      res.writeHead(200).end(JSON.stringify({ reply, provider: "freellmapi" }));
    } catch {
      res.writeHead(503).end(JSON.stringify({ error: "AI providers unavailable or not configured" }));
    }
  }
});
server.listen(port, "0.0.0.0", () => console.log(`NEXORA API listening on ${port}`));
