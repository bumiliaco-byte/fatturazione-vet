// Supabase Edge Function "invia-promemoria": invia al cliente un promemoria (vaccino / appuntamento) tramite Brevo.
// Stessi segreti e stesso limite giornaliero di "invia-fattura" (BREVO_API_KEY, MITTENTE_EMAIL, registra_invio_email).
// "Verify JWT" disattivato: l'utente viene verificato qui con supabase.auth.getUser().
import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const EMAIL_RE = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "metodo non consentito" }, 405);
  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const apikey = req.headers.get("apikey") ?? "";
    if (!authHeader.startsWith("Bearer ") || !apikey) return json({ error: "non autenticato" }, 401);
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, apikey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    });
    const { data: { user } } = await sb.auth.getUser(authHeader.slice(7));
    if (!user) return json({ error: "non autenticato" }, 401);

    const b = await req.json();
    const to = String(b.to ?? "").trim();
    const replyTo = String(b.replyTo ?? "").trim();
    const subject = String(b.subject ?? "").trim().slice(0, 200);
    const text = String(b.text ?? "").trim().slice(0, 3000);
    const studio = String(b.studioNome ?? "").replace(/[<>"]/g, "").trim().slice(0, 70) || "Fatturazione Vet";
    if (!EMAIL_RE.test(to)) return json({ error: "indirizzo email del cliente non valido" }, 400);
    if (!subject || !text) return json({ error: "oggetto o messaggio mancanti" }, 400);

    const reg = await sb.rpc("registra_invio_email", { p_dest: to });
    if (reg.error) {
      if (/LIMITE/.test(reg.error.message)) return json({ error: "Limite di 50 email nelle ultime 24 ore raggiunto." }, 429);
      return json({ error: reg.error.message }, 500);
    }

    const r = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": Deno.env.get("BREVO_API_KEY")!, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: { name: studio, email: Deno.env.get("MITTENTE_EMAIL") },
        to: [{ email: to }],
        replyTo: { email: EMAIL_RE.test(replyTo) ? replyTo : user.email },
        subject,
        textContent: text,
      }),
    });
    if (!r.ok) return json({ error: "invio non riuscito (" + r.status + "): " + (await r.text()).slice(0, 300) }, 502);
    return json({ ok: true });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
