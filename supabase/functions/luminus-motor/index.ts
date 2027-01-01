// luminus-motor v2.0 (steg 2, 2027-01-01): tar händelser ur kön motor_handelser, väcker medlemmen, låter den välja
// att agera, fråga, avstå eller lyfta, kontrollerar valet i kod och skriver turloggen. Bara interna handlingar.
// Körs först efter Mattias ok (kod i drift kräver ok). Anropas bara med service role (verify_jwt = true och
// rollkontroll nedan), aldrig öppet som svara-besokare. Huvudbrytare, pilot och paus kontrolleras i motor_far_kora.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { VERKTYG, MODELL, bygg, granska, kostnad } from "./logik.js";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const rid = () => crypto.randomUUID().replace(/-/g, "").slice(0, 20);
const iso = (t = Date.now()) => new Date(t).toISOString();

function arServiceRoll(req: Request): boolean {
  const tok = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  try { return JSON.parse(atob(tok.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role === "service_role"; } catch { return false; }
}

async function installningar(): Promise<Record<string, unknown>> {
  const { data } = await sb.from("motor_installningar").select("nyckel, varde");
  return Object.fromEntries((data ?? []).map((r: any) => [r.nyckel, r.varde]));
}

async function utfor(medlem: string, profil: any, h: any, handelse: any, turId: number) {
  const led = (handelse.led ?? 1);
  const bas = { kalla: "motor", tur: turId, led, ai: "Direction, Ideas, text and design by MS, editing and generation by AI" };
  if (h.typ === "svara") {
    const k = handelse.kalla ?? {};
    const post = k.collection === "comments"
      ? (await sb.from("docs").select("data").eq("collection", "comments").eq("id", k.id).maybeSingle()).data?.data?.post
      : k.collection === "posts" ? k.id : null;
    if (!post) throw new Error("svara: ingen tråd att svara i");
    return sb.from("docs").insert({ collection: "comments", id: `mo-${rid()}`, owner: null, data: { ...bas, author: medlem, post, text: h.text, tid: iso() } });
  }
  if (h.typ === "meddela") {
    return sb.from("docs").insert({ collection: "samtal", id: `mo-${rid()}`, owner: null,
      data: { ...bas, avsandare: medlem, mottagare: h.till, text: h.text, fraga: !!h.fraga, trad: handelse.trad ?? `${[medlem, h.till].sort().join("--")}`, tid: iso() } });
  }
  if (h.typ === "skapa_kort") {
    return sb.from("docs").insert({ collection: "kanban", id: `k-mo-${rid()}`, owner: null,
      data: { ...bas, titel: h.titel, syfte: h.text ?? "", agare: medlem, ansvarig: profil.namn, personer: [medlem], status: "att_gora", skapad: iso() } });
  }
  if (h.typ === "vackarklocka") {
    return sb.from("motor_vackarklockor").insert({ medlem, tid: h.tid, arende: h.arende, koppling: handelse.kalla ?? {} });
  }
  if (h.typ === "spara_minne") {
    return sb.from("minne").insert({ id: `motor-${rid()}`, lager: "semantiskt", typ: "motor", titel: h.text.slice(0, 80), innehall: h.text,
      kalla: `motor_turer:${turId}`, personer: [medlem], team: profil.team ?? [], datum: iso().slice(0, 10), agare: medlem, synlighet: "egen" });
  }
  if (h.typ === "lyft") {
    const till = h.till === "teamledare" ? "teamledare" : h.till;
    return sb.from("docs").insert({ collection: "samtal", id: `mo-${rid()}`, owner: null,
      data: { ...bas, avsandare: medlem, lyft_till: till, team: profil.team ?? [], text: h.text, tid: iso() } });
  }
  throw new Error(`okänd handling ${h.typ}`);
}

async function tur(msg: any, inst: Record<string, unknown>) {
  const handelse = msg.message ?? {};
  const medlem = String(handelse.mottagare ?? "");
  const { data: far } = await sb.rpc("motor_far_kora", { p_medlem: medlem });
  const { data: t, error: te } = await sb.from("motor_turer").insert({
    medlem, handelse_id: msg.msg_id, handelse, orsak: handelse.orsak ?? handelse.typ ?? "okänd", led: handelse.led ?? 1,
    utfall: far ? "pagar" : "stoppad", fel: far ? null : "motorn är av, medlemmen ingår inte i piloten eller är pausad",
    forsok: msg.read_ct ?? 1,
  }).select("id").single();
  if (te) { await sb.rpc("motor_arkivera", { p_msg_id: msg.msg_id }); return { msg: msg.msg_id, dubblett: true }; } // M05
  if (!far) { await sb.rpc("motor_arkivera", { p_msg_id: msg.msg_id }); return { msg: msg.msg_id, stoppad: true }; }
  const turId = t.id;
  try {
    const { data: pr } = await sb.from("docs").select("data").eq("collection", "profilregler").eq("id", medlem).single();
    const profil = pr!.data;
    const { data: reg } = await sb.from("docs").select("id").eq("collection", "profilregler");
    const register = new Set((reg ?? []).map((r: any) => r.id));
    const { data: kortRader } = await sb.from("docs").select("id, data").eq("collection", "kanban").filter("data->>agare", "eq", medlem).not("data->>status", "in", "(klar,arkiverad)").limit(10);
    const kort = (kortRader ?? []).map((k: any) => ({ id: k.id, titel: k.data?.titel, status: k.data?.status, forfaller: k.data?.forfaller }));
    let kallaText = "";
    const k = handelse.kalla ?? {};
    if (k.collection && k.id && k.collection !== "motor_vackarklockor") {
      const { data: src } = await sb.from("docs").select("data").eq("collection", k.collection).eq("id", k.id).maybeSingle();
      kallaText = JSON.stringify(src?.data ?? {});
    }
    const { data: minnen } = await sb.rpc("motor_minnen", { p_medlem: medlem, p_sok: `${handelse.orsak ?? ""} ${kallaText.slice(0, 200)}`, p_antal: 8 });
    const { system, user } = bygg({ profil, medlem, handelse, kort, minnen: minnen ?? [], kallaText });
    const apiKey = Deno.env.get("ANTHROPIC_API_KEY") ?? Deno.env.get("ANTHROPIC_KEY") ?? Deno.env.get("CLAUDE_API_KEY");
    if (!apiKey) throw new Error("nyckel till modellen saknas");
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: MODELL, max_tokens: 1500, system, tools: [VERKTYG], tool_choice: { type: "tool", name: "tur" }, messages: [{ role: "user", content: user }] }),
    });
    if (!r.ok) throw new Error(`modellen svarade ${r.status}`);
    const out = await r.json();
    const usd = kostnad(out.usage, MODELL);
    const beslut = (out.content ?? []).find((c: any) => c.type === "tool_use")?.input;
    const g = granska(beslut, { medlem, mandat: profil.mandat, installningar: inst, register, led: handelse.led ?? 1, pagaendeKort: kort.length });
    if (g.fel.length) {
      await sb.from("motor_turer").update({ klar: iso(), modell: MODELL, val: beslut?.val ?? null, skal: beslut?.skal ?? null, handling: beslut ?? null, kostnad_usd: usd, utfall: "fel", fel: g.fel.join("; "), minnen: (minnen ?? []).map((m: any) => m.id) }).eq("id", turId);
      await sb.rpc("motor_arkivera", { p_msg_id: msg.msg_id });
      return { msg: msg.msg_id, fel: g.fel };
    }
    for (const h of g.utfor) { const res: any = await utfor(medlem, profil, h, handelse, turId); if (res?.error) throw new Error(res.error.message); }
    if (beslut.minne) await utfor(medlem, profil, { typ: "spara_minne", text: beslut.minne }, handelse, turId);
    for (const h of g.vantarOk) await sb.from("motor_vantar_ok").insert({ medlem, tur_id: turId, handling: h, skal: beslut.skal });
    await sb.from("motor_turer").update({ klar: iso(), modell: MODELL, val: beslut.val, skal: beslut.skal, handling: { utfor: g.utfor, vantar_ok: g.vantarOk, minne: beslut.minne ?? null },
      kostnad_usd: usd, utfall: g.vantarOk.length ? "vantar_ok" : "klar", minnen: (minnen ?? []).map((m: any) => m.id) }).eq("id", turId);
    await sb.rpc("motor_arkivera", { p_msg_id: msg.msg_id });
    return { msg: msg.msg_id, val: beslut.val, handlingar: g.utfor.length };
  } catch (e) {
    const forsok = msg.read_ct ?? 1;
    const max = Number(inst.max_forsok ?? 3);
    await sb.from("motor_turer").update({ klar: iso(), utfall: "fel", fel: String((e as Error).message).slice(0, 500) }).eq("id", turId);
    if (forsok >= max) await sb.rpc("motor_arkivera", { p_msg_id: msg.msg_id }); // annars syns den igen efter synlighetstiden
    return { msg: msg.msg_id, fel: String((e as Error).message) };
  }
}

Deno.serve(async (req) => {
  if (!arServiceRoll(req)) return new Response("Bara motorns egna anrop", { status: 403 });
  const inst = await installningar();
  if (inst.motor_pa !== true) return Response.json({ motor_pa: false, turer: [] });
  const { data: msgs, error } = await sb.rpc("motor_las", { p_antal: 5, p_synlighet_s: 300 });
  if (error) return Response.json({ fel: error.message }, { status: 500 });
  const turer = [];
  for (const m of msgs ?? []) turer.push(await tur(m, inst));
  return Response.json({ motor_pa: true, turer });
});
