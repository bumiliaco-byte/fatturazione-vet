// Supabase Edge Function "whatsapp-webhook": riceve da Meta gli esiti dei messaggi (inviato, consegnato, letto, errore)
// e aggiorna la tabella invii_promemoria. Le risposte dei clienti restano nell'app WhatsApp Business sul telefono.
// URL da indicare in Meta (App → WhatsApp → Configurazione → Webhook), campo "messages":
//   https://xxtftwydmzxsaagsaqpj.supabase.co/functions/v1/whatsapp-webhook
// Segreti: WA_VERIFY_TOKEN (scelto da noi, da ripetere in Meta), WA_APP_SECRET (App → Impostazioni → Di base).
// "Verify JWT" disattivato: Meta non invia token Supabase; la firma X-Hub-Signature-256 viene verificata qui.
import { createClient } from "jsr:@supabase/supabase-js@2";

const RANK: Record<string, number> = { in_invio: 0, inviato: 1, consegnato: 2, letto: 3, errore: 4 };
const MAP: Record<string, string> = { sent: "inviato", delivered: "consegnato", read: "letto", failed: "errore" };

async function firmaValida(raw: string, header: string | null) {
  const secret = Deno.env.get("WA_APP_SECRET");
  if (!secret || !header?.startsWith("sha256=")) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw)));
  const hex = [...sig].map((b) => b.toString(16).padStart(2, "0")).join("");
  const exp = header.slice(7);
  if (hex.length !== exp.length) return false;
  let d = 0; for (let i = 0; i < hex.length; i++) d |= hex.charCodeAt(i) ^ exp.charCodeAt(i);
  return d === 0;
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  if (req.method === "GET") {
    const tok = Deno.env.get("WA_VERIFY_TOKEN");
    const ok = !!tok && url.searchParams.get("hub.mode") === "subscribe" && url.searchParams.get("hub.verify_token") === tok;
    return ok ? new Response(url.searchParams.get("hub.challenge") || "", { status: 200 }) : new Response("forbidden", { status: 403 });
  }
  if (req.method !== "POST") return new Response("method not allowed", { status: 405 });
  const raw = await req.text();
  if (!(await firmaValida(raw, req.headers.get("x-hub-signature-256")))) return new Response("firma non valida", { status: 401 });

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const b = JSON.parse(raw || "{}");
  for (const entry of b.entry || []) for (const ch of entry.changes || []) for (const s of ch.value?.statuses || []) {
    const esito = MAP[s.status]; if (!esito || !s.id) continue;
    const { data: row } = await sb.from("invii_promemoria").select("id, esito").eq("wa_message_id", s.id).maybeSingle();
    if (!row || (esito !== "errore" && RANK[esito] <= RANK[row.esito])) continue; // non si torna indietro (letto → consegnato)
    const e = s.errors?.[0];
    await sb.from("invii_promemoria").update({
      esito, aggiornato: new Date().toISOString(),
      ...(esito === "errore" ? { errore: [e?.title, e?.error_data?.details].filter(Boolean).join(": ").slice(0, 300) || "invio non riuscito" } : {}),
    }).eq("id", row.id);
  }
  return new Response("ok", { status: 200 }); // Meta vuole sempre 200, altrimenti ritenta
});
