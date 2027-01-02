// luminus-motor v2.1 (steg 4: ledningsmöte och större förslag, 2027-01-02): tar händelser ur kön motor_handelser, väcker medlemmen, låter den
// välja att agera, fråga, avstå eller lyfta, kontrollerar valet i kod och skriver turloggen.
// Läggs ut först efter Mattias ok. Ingången kräver nyckeln motor_ingang, som bara finns i databasens valv
// (motor_ingang_ok). Funktionen läggs ut med verify_jwt = false, eftersom nyckeln prövas här.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { VERKTYG, MAX_UT, bygg, byggMejl, granska, hogstaKostnad, kostnad, mejlform, kandaModeller, anropaModell, kanSvara, klockLed, lofteKoppling, sidtext, beslutUr } from "./logik.js";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const iso = (t = Date.now()) => new Date(t).toISOString();
const AI = "Direction, Ideas, text and design by MS, editing and generation by AI";

// Databasfel får aldrig passera tyst: då skulle en handling se gjord ut utan att vara det.
async function kor<T = any>(q: PromiseLike<{ data: T; error: any }>): Promise<T> {
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data;
}
const lagg = (tabell: string, rad: any, onConflict: string) => kor(sb.from(tabell).upsert(rad, { onConflict, ignoreDuplicates: true }));

async function sajt(vag: string): Promise<string> {
  try {
    const r = await fetch(`https://vretacollective.com/${vag}`, { signal: AbortSignal.timeout(5000) });
    return r.ok ? await r.text() : "";
  } catch { return ""; }
}
async function sidfot(medlem: string): Promise<string> {
  const h = await sajt(`sidfot/${medlem}`);
  const a = h.indexOf("<table"), b = h.lastIndexOf("</table>");
  return a >= 0 && b > a ? h.slice(a, b + 8) : "";
}

// Varje handling har ett fast id ur händelsen och ordningen, så att ett nytt försök inte gör samma sak två gånger.
async function utfor(medlem: string, profil: any, h: any, handelse: any, turId: number, id: string, inst: any) {
  const led = handelse.led ?? 1;
  const bas = { kalla: "motor", tur: turId, led, ai: AI };
  const team = [].concat(profil.team ?? []);
  if (h.typ === "mejl") {
    const form = mejlform(h.text, profil, await sidfot(medlem));
    const svar = handelse.typ === "mejl";
    const status = await kor(sb.rpc("motor_mejl_ut", { p_id: id, p_tur: turId, p_medlem: medlem, p_svar_pa: svar ? handelse.kalla.id : null,
      p_motpart: svar ? null : h.till, p_amne: svar ? null : h.titel, p_text: form.text, p_html: form.html }));
    return `mejl ${status}`;
  }
  if (h.typ === "svara") {
    const k = handelse.kalla ?? {};
    if (k.collection === "motor_samtal") {
      const s: any = await kor(sb.from("motor_samtal").select("avsandare, mottagare, trad").eq("id", k.id).single());
      // Efter en påminnelse pekar samtalet på medlemmens eget löfte. Då går svaret till den som fick löftet.
      const till = s.avsandare === medlem ? s.mottagare : s.avsandare;
      if (!till) throw new Error("svara: ingen att svara");
      await lagg("motor_samtal", { id, trad: s.trad, avsandare: medlem, mottagare: till, text: h.text, led, tur_id: turId }, "id");
      return "svar till kollega";
    }
    if (k.collection === "kanban") {
      const s: any = await kor(sb.from("docs").select("data").eq("collection", "kanban").eq("id", k.id).single());
      const fran = s.data?.begaran?.fran;
      if (!fran) throw new Error("svara: kortet har ingen begäran");
      await lagg("motor_samtal", { id, trad: `kort--${k.id}`, avsandare: medlem, mottagare: fran, text: h.text, led, tur_id: turId }, "id");
      return "svar på begäran";
    }
    if (k.collection !== "comments") throw new Error("svara: ingen tråd att svara i");
    const c: any = await kor(sb.from("docs").select("data").eq("collection", "comments").eq("id", k.id).single());
    await lagg("docs", { collection: "comments", id, owner: null, data: { ...bas, author: medlem, post: c.data.post, text: h.text, tid: iso() } }, "collection,id");
    return "kommentar";
  }
  if (h.typ === "begar") return await kor(sb.rpc("motor_begar", { p_id: id, p_kort: h.kort, p_medlem: medlem, p_till: h.till, p_text: h.text, p_led: led, p_tur: turId }));
  if (h.typ === "meddela") {
    await lagg("motor_samtal", { id, trad: handelse.trad ?? [medlem, h.till].sort().join("--"), avsandare: medlem, mottagare: h.till, text: h.text, fraga: !!h.fraga, led, tur_id: turId }, "id");
    return "meddelande";
  }
  if (h.typ === "lyft") {
    await lagg("motor_samtal", { id, trad: `lyft--${medlem}--${handelse.typ === "mejl" ? "mejl" : h.till}`, avsandare: medlem, lyft_till: h.till, team, text: h.text, led, tur_id: turId }, "id");
    return "lyft";
  }
  if (h.typ === "skapa_kort") {
    // Databasen sätter id, ägare, källa och läge och håller gränsen på tre öppna motorkort under lås.
    return await kor(sb.rpc("motor_kort_nytt", { p_kort: `k-${id}`, p_medlem: medlem, p_data: { tur: turId, ai: AI, titel: h.titel, syfte: h.text ?? "", ansvarig: profil.namn,
      team: team[0] ?? null, initiativ: h.initiativ || null, grund: h.grund ? { typ: h.grund, text: h.varfor ?? "", ur: h.ur ?? null } : null, skapad: iso(), klar: null, pagar_sedan: null, dator: false, verktyg: [], beroenden: [], varde: h.varde ?? 2, komplexitet: h.komplexitet ?? 1, kapacitet: h.kapacitet ?? "S", prioritet: null, // prioriteten räknas av Varpen (R21 punkt 3)
      logg: [{ av: profil.namn, tid: iso(), andring: "Nytt kort från motorn." }] } }));
  }
  if (h.typ === "skapa_initiativ") {
    return await kor(sb.rpc("motor_initiativ_nytt", { p_kort: `k-${id}`, p_medlem: medlem, p_data: { tur: turId, ai: AI, titel: h.titel, syfte: h.text, ansvarig: profil.namn, verksamhet: h.verksamhet,
      skapad: iso(), klar: null, dator: false, verktyg: [], beroenden: [], varde: h.varde, komplexitet: h.komplexitet, kapacitet: h.kapacitet,
      logg: [{ av: profil.namn, tid: iso(), andring: "Nytt initiativ från motorn." }] } }));
  }
  if (h.typ === "skicka_forslag") {
    // Förslaget läggs i den låsta tabellen motor_forslag, och Etern väcks av databasen.
    return await kor(sb.rpc("motor_forslag_nytt", { p_id: `fs-${id}`, p_medlem: medlem, p_data: { titel: h.titel, verksamhet: h.verksamhet, kravspec: h.kravspec, nytta: h.nytta, demo: h.demo } }));
  }
  if (h.typ === "besluta_forslag") return await kor(sb.rpc("motor_forslag_beslut", { p_id: id, p_forslag: h.forslag, p_medlem: medlem, p_beslut: h.beslut, p_text: h.text, p_led: led + 1, p_tur: turId }));
  if (h.typ === "uppdatera_kort") return await kor(sb.rpc("motor_kort_andra", { p_id: id, p_kort: h.kort, p_medlem: medlem, p_status: h.status ?? null, p_text: h.text }));
  if (h.typ === "vackarklocka") {
    const lofte = h.lofteNr != null;
    let koppling: any = { ...(handelse.kalla ?? {}), led };
    if (lofte) {
      // Löftet kopplas till den egna repliken, så att svaret når rätt person. En påminnelse per samtal och mottagare räcker.
      const egen = id.replace(/\d+$/, String(h.lofteNr));
      const s: any = await kor(sb.from("motor_samtal").select("trad, mottagare").eq("id", egen).maybeSingle());
      const vantar: any = await kor(sb.from("motor_vackarklockor").select("koppling").eq("medlem", medlem).eq("status", "vantar").not("koppling->>lofte", "is", null));
      koppling = lofteKoppling({ rad: s, egen, kalla: koppling, led, vantar: vantar.map((x: any) => x.koppling) });
      if (!koppling) return "påminnelse finns redan";
    } else {
      // En klocka som hör till ett samtal fortsätter kedjan. Ryms inget svar när den ringer sätts den inte.
      if (["motor_samtal", "comments"].includes(koppling.collection) && klockLed(koppling) >= Number(inst.max_led ?? 5)) return "väckarklocka hoppad: kedjan är slut";
      const finns: any = await kor(sb.from("motor_vackarklockor").select("id").eq("medlem", medlem).eq("tid", h.tid).eq("arende", h.arende).limit(1));
      if (finns.length) return "väckarklocka";
      const vantar: any = await kor(sb.from("motor_vackarklockor").select("id").eq("medlem", medlem).eq("status", "vantar").is("koppling->>lofte", null).limit(3));
      if (vantar.length >= 3) return "väckarklocka hoppad: tre väntar redan";
    }
    await kor(sb.from("motor_vackarklockor").insert({ medlem, tid: h.tid, arende: h.arende, koppling }));
    return "väckarklocka";
  }
  if (h.typ === "spara_minne") {
    await lagg("minne", { id, lager: "semantiskt", typ: "motor", titel: h.text.slice(0, 80), innehall: h.text, kalla: `motor_turer:${turId}`,
      personer: [medlem], team, datum: iso().slice(0, 10), agare: medlem, synlighet: "egen" }, "id");
    return "minne";
  }
  throw new Error(`okänd handling ${h.typ}`);
}

async function kontext(medlem: string, profil: any, handelse: any, inst: any, kollegor: string[], avvisat: string) {
  const k = handelse.kalla ?? {};
  if (handelse.typ === "mejl") {
    const mejl: any = await kor(sb.from("motor_mejl").select("amne, text, motpart, skapad").eq("id", k.id).eq("medlem", medlem).single());
    const trad: any = await kor(sb.from("motor_mejl").select("riktning, text, skapad").eq("medlem", medlem).eq("motpart", mejl.motpart)
      .lt("skapad", mejl.skapad).in("status", ["mottaget", "skickat"]).order("skapad", { ascending: false }).limit(4));
    return { ...byggMejl({ profil, mejl, trad: trad.reverse(), offentligt: sidtext(await sajt(`medlem/${medlem}`)), avvisat }), kort: [], minnen: [], svarbar: true, teamKort: [], kortandel: null, storforslag: null };
  }
  // Hela medlemmens tavla (R21): kort som medlemmen äger eller medverkar i, i tavlans ordning.
  const kort: any[] = (await kor(sb.rpc("motor_tavla", { p_medlem: medlem }))) ?? [];
  const team = [].concat(profil.team ?? []) as string[];
  const egenTid = handelse.typ === "egen_tid";
  // Medlemmens egna förslag ur inspirationen (R24, R25) och hur de gick i granskningen.
  const forslag: any = egenTid ? (await kor(sb.from("docs").select("text:data->>text, varfor:data->>varfor, status:data->>status, datum:data->>datum").eq("collection", "forslag")
    .eq("data->>person", medlem).is("owner", null).order("data->>datum", { ascending: false }).limit(3)) as any[]).filter((f: any) => f?.text) : [];
  const andel: any = await kor(sb.rpc("motor_andel", { p_medlem: medlem }));
  // Teamets initiativ och kort är medlemmens främsta källa till egna aktiviteter (Mattias 2027-01-02).
  const teamKort: any[] = (await kor(sb.rpc("motor_initiativ", { p_medlem: medlem }))) ?? [];
  const kortandel: any = await kor(sb.rpc("motor_kortandel", { p_medlem: medlem }));
  let kallaText = "";
  let begaran: any = null;
  // Ledningsmötet (steg 4): medlemmarnas förslag och teamets större förslag. Ett förslag till Etern läses av den som leder Etern.
  const ledning: any = handelse.typ === "ledningsmote" ? await kor(sb.rpc("motor_ledning_underlag", { p_medlem: medlem })) : null;
  const storforslag: any = handelse.typ === "forslag" && k.collection === "motor_forslag" ? await kor(sb.rpc("motor_forslag_las", { p_forslag: k.id, p_medlem: medlem })) : null;
  if (k.collection === "motor_samtal") {
    const s: any = await kor(sb.from("motor_samtal").select("trad").eq("id", k.id).single());
    const rader: any = await kor(sb.from("motor_samtal").select("avsandare, text").eq("trad", s.trad).or(`avsandare.eq.${medlem},mottagare.eq.${medlem}`).order("skapad", { ascending: false }).limit(6)); // M12
    kallaText = rader.reverse().map((r: any) => `${r.avsandare}: ${r.text}`).join("\n");
  } else if (["comments", "kanban"].includes(k.collection)) {
    const src: any = await kor(sb.from("docs").select("data").eq("collection", k.collection).eq("id", k.id).maybeSingle());
    kallaText = JSON.stringify(src?.data ?? {});
    begaran = src?.data?.begaran;
  }
  const minnen: any = await kor(sb.rpc("motor_minnen", { p_medlem: medlem, p_sok: `${handelse.orsak ?? ""} ${kallaText.slice(0, 200)}`, p_antal: 8 }));
  const svarbar = kanSvara(handelse, begaran);
  return { ...bygg({ profil, medlem, handelse, kort, minnen, kallaText, mejlPa: inst.mejl_pa === true, svarbar, kollegor, avvisat,
    sist: (handelse.led ?? 1) >= Number(inst.max_led ?? 5), sparlage: Math.max(Number(andel?.medlem ?? 0), Number(andel?.alla ?? 0)) >= 0.8,
    // Egen tid (M15): intressena står i medlemmens profil på sajten, drivkrafterna och ansvaret i registret.
    uppdrag: egenTid ? team.map((t) => inst.team_roll?.[t]).filter(Boolean).join(" ") : "", uppdragen: Array.isArray(inst.uppdrag) ? inst.uppdrag : [], offentligt: egenTid ? sidtext(await sajt(`medlem/${medlem}`)) : "", forslag, teamKort, kortandel, ledning, storforslag }), kort, minnen, svarbar, teamKort, kortandel, storforslag };
}

async function tur(msg: any, inst: Record<string, unknown>) {
  const handelse = { ...(msg.message ?? {}) };
  const start: any = await kor(sb.rpc("motor_borja_tur", { p_msg_id: msg.msg_id, p_handelse: handelse }));
  if (start.skjut_upp) { await kor(sb.rpc("motor_skjut_upp", { p_msg_id: msg.msg_id, p_sekunder: start.skjut_upp })); return { msg: msg.msg_id, vantar: true }; }
  if (start.arkivera) { await kor(sb.rpc("motor_arkivera", { p_msg_id: msg.msg_id })); return { msg: msg.msg_id, arkiverad: start.arkivera }; }
  // En påminnelse om ett samtal väcker medlemmen i samma tråd, så att svaret når den som frågade.
  // Kedjans led följer med, annars kunde löften gå runt utan slut (M23).
  if (handelse.kalla?.collection === "motor_vackarklockor" && ["motor_samtal", "comments"].includes(handelse.koppling?.collection)) {
    handelse.kalla = { collection: handelse.koppling.collection, id: handelse.koppling.id };
    handelse.led = klockLed(handelse.koppling);
  }
  const turId = start.tur;
  const medlem = String(handelse.mottagare);
  const satt = (rad: any) => kor(sb.from("motor_turer").update(rad).eq("id", turId));
  try {
    const pr: any = await kor(sb.from("docs").select("data").eq("collection", "profilregler").eq("id", medlem).single());
    const profil = pr.data;
    const reg: any = await kor(sb.from("docs").select("id, mandat:data->mandat").eq("collection", "profilregler"));
    const kollegor = reg.filter((x: any) => x.id !== medlem && x.mandat?.pilot && x.mandat.pilot_steg <= Number(inst.pilot_steg ?? 0)).map((x: any) => x.id);
    // Ett beslut som redan är godkänt av koden men inte hann utföras klart används igen, i stället för att fråga modellen på nytt.
    const tidigare: any = await kor(sb.from("motor_turer").select("handling, modell, fel").eq("handelse_id", msg.msg_id).eq("medlem", medlem).eq("utfall", "fel").order("id", { ascending: false }));
    // Ett avvisat val berättas för modellen, så att nästa försök inte gör om samma fel.
    const avvisat = tidigare[0]?.handling?.avvisat ? String(tidigare[0].fel ?? "").slice(0, 300) : "";
    const ctx = await kontext(medlem, profil, handelse, inst, kollegor, avvisat);
    let beslut = tidigare.find((t: any) => t.handling?.beslut)?.handling.beslut;
    let modellfel: string[] = []; // modeller som nekade innan en annan tog över
    const ny = !beslut;
    if (ny) {
      const tecken = new TextEncoder().encode(ctx.system + ctx.user + JSON.stringify(VERKTYG)).length;
      const lista = kandaModeller(await kor(sb.rpc("motor_modeller", { p_medlem: medlem, p_typ: handelse.typ ?? "" })), handelse.typ);
      const apiKey = Deno.env.get("ANTHROPIC_API_KEY") ?? Deno.env.get("ANTHROPIC_KEY") ?? Deno.env.get("CLAUDE_API_KEY");
      if (!apiKey) throw new Error("nyckel till modellen saknas");
      const signal = AbortSignal.timeout(110000); // gemensam för alla försök, så att turen hinner klart
      const svar: any = await anropaModell(lista, {
        reservera: (m: string) => kor(sb.rpc("motor_reservera", { p_tur: turId, p_hogst_usd: hogstaKostnad(m, tecken) })),
        notera: satt,
        anropa: async (m: string) => {
          const r = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST", signal,
            headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
            body: JSON.stringify({ model: m, max_tokens: MAX_UT, system: ctx.system, tools: [VERKTYG], tool_choice: { type: "auto" }, messages: [{ role: "user", content: ctx.user }] }),
          });
          return r.ok ? { ok: true, out: await r.json() } : { ok: false, fel: `modellen svarade ${r.status}: ${(await r.text()).slice(0, 200)}` };
        },
      });
      modellfel = svar.fel;
      if (!svar.modell) { await satt({ klar: iso(), utfall: "stoppad", fel: "månadens kostnadstak är nått" }); await kor(sb.rpc("motor_arkivera", { p_msg_id: msg.msg_id })); return { msg: msg.msg_id, tak: true }; }
      const out = svar.out;
      await satt({ kostnad_usd: kostnad(out.usage, svar.modell) });
      beslut = beslutUr(out);
    }
    // Ett beslut som koden redan har godkänt får gå klart: kort som det redan har skapat eller gjort klara fäller inte omförsöket.
    // Databasen prövar ändå ägaren varje gång.
    const redan: string[] = ny ? [] : (beslut?.handlingar ?? []).filter((x: any) => x?.typ === "uppdatera_kort" && typeof x.kort === "string").map((x: any) => x.kort);
    const g = granska(beslut, { medlem, typ: handelse.typ, mandat: profil.mandat, installningar: inst, register: new Set(reg.map((x: any) => x.id)), led: handelse.led ?? 1,
      svarbar: ctx.svarbar, egnaKort: [...ctx.kort.filter((x: any) => x.egen).map((x: any) => x.id), ...redan], motorKort: [...ctx.kort.filter((x: any) => x.motor).map((x: any) => x.id), ...redan],
      teamKort: ctx.teamKort.map((x: any) => x.id), forstudierFullt: ny && !!ctx.storforslag && Number(ctx.storforslag.pagaende) >= Number(ctx.storforslag.hogst), forslagId: ctx.storforslag?.status === "skickat" || (!ny && ctx.storforslag) ? ctx.storforslag.id : null, farFritt: !ny || ctx.kortandel?.far_fritt === true,
      oppnaInitiativ: ctx.teamKort.filter((x: any) => x.initiativ && !String(x.id).startsWith(`k-mo-${msg.msg_id}-`)).length,
      pagaendeKort: Number(await kor(sb.rpc("motor_motorkort", { p_medlem: medlem, p_utom: `k-mo-${msg.msg_id}-` }))) });
    const logg = { val: beslut?.val ?? null, skal: beslut?.skal ?? null, minnen: ctx.minnen.map((m: any) => m.id) };
    if (g.fel.length) { await satt({ ...logg, val: null, handling: { avvisat: beslut ?? null, modellfel } }); throw new Error(g.fel.join("; ")); }
    await satt({ ...logg, handling: { beslut, modellfel } });
    const gjort: string[] = [];
    let i = 0;
    for (const h of g.utfor) gjort.push(await utfor(medlem, profil, h, handelse, turId, `mo-${msg.msg_id}-${i++}`, inst));
    if (g.minne) gjort.push(await utfor(medlem, profil, { typ: "spara_minne", text: g.minne }, handelse, turId, `mo-${msg.msg_id}-m`, inst));
    for (const h of g.vantarOk) await kor(sb.from("motor_vantar_ok").insert({ medlem, tur_id: turId, handling: h, skal: beslut.skal }));
    const vantar = g.vantarOk.length > 0 || gjort.includes("mejl vantar_ok");
    await satt({ klar: iso(), handling: { beslut, gjort, modellfel }, extern: gjort.some((x) => x.startsWith("mejl")), utfall: vantar ? "vantar_ok" : "klar" });
    // Räkningen av minnen är statistik. Den får aldrig göra en klar tur till ett fel, för då skulle turen köras om.
    if (logg.minnen.length) await kor(sb.rpc("motor_minnen_anvanda", { p_ids: logg.minnen })).catch((e) => console.error("minnen", e.message));
    await kor(sb.rpc("motor_arkivera", { p_msg_id: msg.msg_id }));
    return { msg: msg.msg_id, val: beslut.val, gjort };
  } catch (e) {
    // Händelsen ligger kvar i kön och syns igen efter synlighetstiden. Efter tre försök arkiverar motor_borja_tur den (M24).
    const fel = String((e as Error).message).slice(0, 500);
    await satt({ klar: iso(), utfall: "fel", fel });
    return { msg: msg.msg_id, fel };
  }
}

Deno.serve(async (req) => {
  const nyckel = req.headers.get("x-motor-ingang") ?? "";
  const { data: ok } = await sb.rpc("motor_ingang_ok", { p_nyckel: nyckel });
  if (ok !== true) return new Response("Bara motorns egna anrop", { status: 403 });
  try {
    const rader: any = await kor(sb.from("motor_installningar").select("nyckel, varde"));
    const inst = Object.fromEntries(rader.map((r: any) => [r.nyckel, r.varde]));
    if (inst.motor_pa !== true) return Response.json({ motor_pa: false, turer: [] });
    const msgs: any = await kor(sb.rpc("motor_las", { p_antal: 5, p_synlighet_s: 300 }));
    const arbete = Promise.all((msgs ?? []).map((m: any) => tur(m, inst).catch((e) => ({ msg: m.msg_id, fel: String(e.message) })))).then((t) => { console.log(JSON.stringify(t)); return t; });
    // Databasens anrop väntar bara fem sekunder. Turerna körs klart i bakgrunden; utfallet står i motor_turer.
    const er = (globalThis as any).EdgeRuntime;
    if (er?.waitUntil) { er.waitUntil(arbete); return Response.json({ motor_pa: true, startade: (msgs ?? []).length }); }
    return Response.json({ motor_pa: true, turer: await arbete });
  } catch (e) { return Response.json({ fel: String((e as Error).message) }, { status: 500 }); }
});
