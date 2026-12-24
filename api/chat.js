// /api/chat – Patchwerks patchassistent på vretasound.com/patchwerk: "beskriv bilden i ord, så byggs patchen".
// Samma uppdrag som /api/chat i Patchwerks egen server (server.mjs), men mot Anthropic och bara för sajtens ägare.
// Assistenten får Patchwerks egen instruktion och katalog, som byggs ur nodbiblioteket: Elements och Epic Waters är med.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
import { systemPrompt, TOOLS } from '../public/vreta-sound-system/patchwerk/ai/catalog.js';
import { sparr, anthropic, tillAnthropic, franAnthropic, verktyg } from './_patchwerk.js';

export const config = { maxDuration: 120 };
const SYSTEM = systemPrompt();

export default async function handler(req, res) {
  if (sparr(req, res, { perMinut: 30 })) return;   // en fråga kan ta upp till fjorton turer hos klienten
  try {
    /* tak för en fråga: samtalets längd och storlek, och högst trettio bilder (de senaste; en provspelning av en rigg skickar en bild per drag, upp till 26) */
    const ra = Array.isArray(req.body?.messages) ? req.body.messages : [];
    if (ra.length > 300 || JSON.stringify(ra).length > 2.5e6) return res.status(413).json({ error: 'The conversation has grown too long. Start a new chat.' });
    const messages = tillAnthropic(ra);
    let bilder = 0;
    for (let i = messages.length - 1; i >= 0; i--) messages[i].content = messages[i].content.map((b) => (b.type === 'image' && ++bilder > 30 ? { type: 'text', text: '[an earlier snapshot of the output]' } : b));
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
