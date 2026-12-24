// /api/decide – ett beslut åt Patchwerks Live DJ: vilket drag passar musiken just nu. Svaret har ungefär en takt på sig.
// Samma uppdrag som /api/decide i Patchwerks egen server, men mot Anthropic (en snabb modell) och bara för sajtens ägare.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
import { sparr, anthropic, djFraga, djSvar, DJ_SYSTEM } from './_patchwerk.js';

export const config = { maxDuration: 15 };

export default async function handler(req, res) {
  if (sparr(req, res, { perMinut: 90 })) return;
  try {
    const { state, questions } = req.body || {};
    if (!questions || typeof questions !== 'object' || JSON.stringify(req.body).length > 1e5) return res.status(400).json({ error: 'bad request', status: 400 });
    const r = await anthropic({
      model: (process.env.PATCHWERK_DJ_MODEL || 'claude-haiku-5-5').trim(),
      max_tokens: 220,   // svaret är kort: ett drag eller en nivå per fråga
      system: DJ_SYSTEM,
      messages: [{ role: 'user', content: djFraga(state, questions) }],
    }, 5000);
    if (r.status !== 200) return res.status(502).json({ error: String(r.json.error?.message ?? `The model answered ${r.status}`).slice(0, 300), status: r.status });
    const answers = djSvar((r.json.content ?? []).filter((b) => b.type === 'text').map((b) => b.text).join(''), questions);
    if (!answers) return res.status(502).json({ error: 'The model gave no usable answer', status: 502 });
    res.status(200).json({ answers, usage: r.json.usage, model: r.json.model });
  } catch (e) {
    res.status(e.name === 'TimeoutError' ? 504 : 500).json({ error: String(e.message || e).slice(0, 300), status: 500 });
  }
}
