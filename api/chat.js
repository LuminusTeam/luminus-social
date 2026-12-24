// /api/chat – Patchwerks patchassistent på vretasound.com/patchwerk: "beskriv bilden i ord, så byggs patchen".
// Samma uppdrag som /api/chat i Patchwerks egen server (server.mjs), men mot Anthropic och bara för sajtens ägare.
// Assistenten får Patchwerks egen instruktion och katalog, som byggs ur nodbiblioteket: Elements och Epic Waters är med.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
import { systemPrompt, TOOLS } from '../public/vreta-sound-system/patchwerk/ai/catalog.js';
import { sparr, anthropic, tillAnthropic, franAnthropic, verktyg } from './_patchwerk.js';

export const config = { maxDuration: 120 };
const SYSTEM = systemPrompt();

export default async function handler(req, res) {
  if (sparr(req, res, { perMinut: 12 })) return;
  try {
    const messages = tillAnthropic(req.body?.messages);
    if (!messages.length || messages[0].role !== 'user') return res.status(400).json({ error: 'no messages' });
    const r = await anthropic({
      model: (process.env.PATCHWERK_MODEL || 'claude-sonnet-5-6').trim(),
      max_tokens: 12000,
      system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],   // den långa, oföränderliga instruktionen cachas mellan turerna
      tools: verktyg(TOOLS),
      messages,
    }, 110000);
    if (r.status !== 200 || !Array.isArray(r.json.content)) {
      console.error('patchwerk chat', r.status, JSON.stringify(r.json).slice(0, 300));
      return res.status(502).json({ error: String(r.json.error?.message || `The model answered ${r.status}`).slice(0, 500) });
    }
    res.status(200).json(franAnthropic(r.json));
  } catch (e) {
    console.error('patchwerk chat', e);
    res.status(500).json({ error: String(e.message || e).slice(0, 300) });
  }
}
