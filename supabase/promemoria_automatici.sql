-- Promemoria automatici (WhatsApp / email): registro degli invii ed esecuzione oraria.
-- Da eseguire una volta nell'SQL Editor di Supabase.
-- Gli esiti stanno in una tabella separata da "archivi" perché l'app salva l'archivio in blocco:
-- se la funzione automatica scrivesse dentro "archivi", un salvataggio contemporaneo dall'app la sovrascriverebbe.

create table if not exists public.invii_promemoria (
  id              bigserial primary key,
  user_id         uuid not null references auth.users(id) on delete cascade,
  promemoria_id   text not null,
  data_promemoria date not null,
  canale          text not null check (canale in ('whatsapp','email','nessuno')),
  destinatario    text,
  esito           text not null default 'in_invio'
                  check (esito in ('in_invio','inviato','consegnato','letto','errore')),
  errore          text,
  wa_message_id   text,
  creato          timestamptz not null default now(),
  aggiornato      timestamptz not null default now(),
  -- un solo invio automatico per promemoria e per data (se la data cambia, il promemoria si può rinviare)
  unique (user_id, promemoria_id, data_promemoria)
);
create index if not exists invii_promemoria_msg on public.invii_promemoria (wa_message_id);

alter table public.invii_promemoria enable row level security;
drop policy if exists "leggo i miei invii" on public.invii_promemoria;
create policy "leggo i miei invii" on public.invii_promemoria for select using (auth.uid() = user_id);
-- l'utente può cancellare un esito (es. per far ripartire un invio dopo aver corretto il numero)
drop policy if exists "cancello i miei invii" on public.invii_promemoria;
create policy "cancello i miei invii" on public.invii_promemoria for delete using (auth.uid() = user_id);
-- inserimenti e aggiornamenti solo dalle Edge Function (service role)

-- Esecuzione ogni ora: la funzione invia solo quando in Italia sono le 10 (gestisce ora legale/solare).
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule('promemoria-automatici') where exists (select 1 from cron.job where jobname = 'promemoria-automatici');
select cron.schedule('promemoria-automatici', '0 * * * *', $$
  select net.http_post(
    url     := 'https://xxtftwydmzxsaagsaqpj.supabase.co/functions/v1/promemoria-automatici',
    headers := jsonb_build_object('content-type','application/json','x-cron-secret','SOSTITUIRE_CON_CRON_SECRET'),
    body    := '{}'::jsonb,
    timeout_milliseconds := 60000);
$$);
