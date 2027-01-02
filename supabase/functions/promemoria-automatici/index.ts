// Supabase Edge Function "promemoria-automatici": chiamata ogni ora da pg_cron (vedi supabase/promemoria_automatici.sql).
// Alle 10 ora italiana invia i promemoria attivi che scadono entro N giorni (Impostazioni → Promemoria):
//  - WhatsApp (modello approvato da Meta) se il cliente ha dato il consenso e ha un cellulare;
//  - altrimenti email (se attivato nelle impostazioni e il cliente ha un'email);
//  - altrimenti registra un errore, così la dottoressa lo vede e avvisa a mano.
// Gli esiti vanno nella tabella invii_promemoria (mai dentro "archivi").
// Segreti: CRON_SECRET, WA_TOKEN, WA_PHONE_NUMBER_ID, WA_TEMPLATE (facoltativo), WA_TEMPLATE_LANG (facoltativo),
//          BREVO_API_KEY, MITTENTE_EMAIL. "Verify JWT" disattivato: l'accesso è protetto da CRON_SECRET.
import { createClient } from "jsr:@supabase/supabase-js@2";

const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
const EMAIL_RE = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;
const TZ = "Europe/Rome";
const GRAPH = "https://graph.facebook.com/v21.0";

const romeParts = (d = new Date()) => Object.fromEntries(
  new Intl.DateTimeFormat("en-GB", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hour12: false })
    .formatToParts(d).map((p) => [p.type, p.value]));
const addDays = (iso: string, n: number) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dataLunga = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const tipoLabel = (p: any) => (p.tipo === "Altro" && p.tipoAltro ? p.tipoAltro : (p.tipo || "")).toLowerCase();
function telefono(t: string) {
  let n = String(t || "").replace(/[^\d+]/g, ""); if (!n) return "";
  if (n.startsWith("+")) n = n.slice(1); else if (n.startsWith("00")) n = n.slice(2);
  else if (/^3\d{8,9}$/.test(n) || /^0\d{5,10}$/.test(n)) n = "39" + n;
  return n.length >= 8 ? n : "";
}
const TESTO_DEFAULT = "Gentile {cliente},\nle ricordiamo di prendere il prossimo appuntamento ({tipo}) per {animale} entro {data}.\n{nota}\nPer prenotare può chiamare il {telefono}.\nCordiali saluti\n{studio}";
function messaggio(S: any, c: any, p: any) {
  let t = String(S.pmTesto || TESTO_DEFAULT).split("\n").filter((l) => !(l.trim() === "{nota}" && !p.nota)).join("\n");
  if (!p.animale) t = t.replace(/\s*per \{animale\}/g, "").replace(/\{animale\}/g, "");
  return t.replace(/\{cliente\}/g, c.nome || "").replace(/\{animale\}/g, p.animale || "").replace(/\{tipo\}/g, tipoLabel(p))
    .replace(/\{data\}/g, dataLunga(p.data)).replace(/\{studio\}/g, S.studio?.nome || "")
    .replace(/\{telefono\}/g, S.pmTel || S.studio?.telefono || "").replace(/\{nota\}/g, p.nota || "").trim();
}

async function inviaWhatsApp(S: any, c: any, p: any, to: string) {
  const token = Deno.env.get("WA_TOKEN"), phoneId = Deno.env.get("WA_PHONE_NUMBER_ID");
  if (!token || !phoneId) throw new Error("WhatsApp non ancora configurato (mancano WA_TOKEN / WA_PHONE_NUMBER_ID)");
  const par = (text: string) => ({ type: "text", text: String(text || "").replace(/\s+/g, " ").trim().slice(0, 200) || "-" });
  const r = await fetch(`${GRAPH}/${phoneId}/messages`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp", to, type: "template",
      template: {
        name: Deno.env.get("WA_TEMPLATE") || "promemoria_appuntamento",
        language: { code: Deno.env.get("WA_TEMPLATE_LANG") || "it" },
        components: [{ type: "body", parameters: [
          par(c.nome), par(tipoLabel(p) || "visita"), par(p.animale || "il suo animale"), par(dataLunga(p.data)),
          par(S.pmTel || S.studio?.telefono || ""),
        ] }],
      },
    }),
  });
  const b = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(b?.error?.error_data?.details || b?.error?.message || `errore WhatsApp ${r.status}`);
  return b?.messages?.[0]?.id as string;
}

async function inviaEmail(S: any, c: any, p: any, to: string) {
  const st = S.studio || {};
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": Deno.env.get("BREVO_API_KEY")!, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { name: String(st.nome || "Fatturazione Vet").replace(/[<>"]/g, "").slice(0, 70), email: Deno.env.get("MITTENTE_EMAIL") },
      to: [{ email: to }],
      ...(EMAIL_RE.test(st.email || "") ? { replyTo: { email: st.email } } : {}),
      subject: `Promemoria: ${tipoLabel(p)}${p.animale ? " per " + p.animale : ""} entro il ${p.data.split("-").reverse().join("/")}${st.nome ? " - " + st.nome : ""}`,
      textContent: messaggio(S, c, p),
    }),
  });
  if (!r.ok) throw new Error(`invio email non riuscito (${r.status}): ${(await r.text()).slice(0, 200)}`);
}

Deno.serve(async (req) => {
  if (!Deno.env.get("CRON_SECRET") || req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) return json({ error: "non autorizzato" }, 401);
  const body = await req.json().catch(() => ({}));
  const now = romeParts();
  if (Number(now.hour) !== 10 && !body.force) return json({ ok: true, saltato: `ora italiana ${now.hour}` });
  const oggi = `${now.year}-${now.month}-${now.day}`;

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: archivi, error } = await sb.from("archivi").select("user_id, dati");
  if (error) return json({ error: error.message }, 500);

  const riepilogo: unknown[] = [];
  for (const a of archivi || []) {
    if (body.user_id && a.user_id !== body.user_id) continue;
    const S = a.dati?.impostazioni || {};
    if (!S.pmAuto) continue;
    const limite = addDays(oggi, Math.max(0, Math.min(60, Number(S.pmAutoGiorni ?? 7))));
    const daInviare = (a.dati?.promemoria || []).filter((p: any) =>
      p.stato === "attivo" && p.auto !== false && p.data >= oggi && p.data <= limite && !(p.avvisi || []).length);
    let emailOggi = 0;
    for (const p of daInviare) {
      const c = (a.dati.clienti || []).find((x: any) => x.id === p.clienteId) || { nome: p.clienteNome || "" };
      const tel = telefono(c.tel), wa = !!(c.consensoWa && tel);
      const mail = !wa && S.pmAutoEmail && EMAIL_RE.test(c.email || "") ? c.email : "";
      const canale = wa ? "whatsapp" : mail ? "email" : "nessuno";
      // "prenota" la riga: se esiste già (già inviato o in corso) non si rinvia
      const ins = await sb.from("invii_promemoria").insert({
        user_id: a.user_id, promemoria_id: p.id, data_promemoria: p.data, canale, destinatario: wa ? tel : mail || null,
      }).select("id").maybeSingle();
      if (ins.error || !ins.data) continue;
      const id = ins.data.id;
      const upd = async (v: Record<string, unknown>) => { await sb.from("invii_promemoria").update({ ...v, aggiornato: new Date().toISOString() }).eq("id", id); };
      try {
        if (wa) { const mid = await inviaWhatsApp(S, c, p, tel); await upd({ esito: "inviato", wa_message_id: mid }); }
        else if (mail) {
          if (++emailOggi > 50) throw new Error("limite di 50 email al giorno raggiunto: riprovo domani");
          await inviaEmail(S, c, p, mail); await upd({ esito: "inviato" });
        } else {
          await upd({ esito: "errore", errore: !c.tel && !c.email ? "Cliente senza cellulare né email: avvisalo a mano"
            : tel && !c.consensoWa ? "Manca il consenso WhatsApp del cliente: avvisalo a mano" : "Nessun recapito utilizzabile: avvisalo a mano" });
        }
        riepilogo.push({ p: p.id, canale, ok: true });
      } catch (e) {
        const msg = String((e as Error).message || e);
        if (/limite di 50/.test(msg)) await sb.from("invii_promemoria").delete().eq("id", id); // domani riprova
        else await upd({ esito: "errore", errore: msg.slice(0, 300) });
        riepilogo.push({ p: p.id, canale, ok: false, errore: msg });
      }
    }
  }
  return json({ ok: true, oggi, inviati: riepilogo });
});
