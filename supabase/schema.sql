-- Schema del database Supabase per Fatturazione Ambulatorio Veterinario.
-- Ogni account ha un solo archivio (clienti, fatture, tariffario, impostazioni) in formato JSON.
-- Le regole RLS garantiscono che ogni utente legga e modifichi solo il proprio archivio.

create table if not exists public.archivi (
  user_id    uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  dati       jsonb not null,
  rev        bigint not null default 1,
  aggiornato timestamptz not null default now(),
  constraint dati_max_20mb check (octet_length(dati::text) < 20000000)
);

alter table public.archivi enable row level security;

drop policy if exists "archivio: lettura propria" on public.archivi;
drop policy if exists "archivio: creazione propria" on public.archivi;
drop policy if exists "archivio: modifica propria" on public.archivi;
create policy "archivio: lettura propria"  on public.archivi for select to authenticated using (user_id = (select auth.uid()));
create policy "archivio: creazione propria" on public.archivi for insert to authenticated with check (user_id = (select auth.uid()));
create policy "archivio: modifica propria" on public.archivi for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.archivi from anon;
grant select, insert, update on public.archivi to authenticated;

-- Salvataggio con controllo di concorrenza: fallisce con CONFLITTO se l'archivio
-- è stato modificato nel frattempo da un altro dispositivo.
create or replace function public.salva_archivio(p_dati jsonb, p_rev bigint)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare nuovo bigint;
begin
  update public.archivi
     set dati = p_dati, rev = rev + 1, aggiornato = now()
   where user_id = auth.uid() and rev = p_rev
  returning rev into nuovo;
  if nuovo is null then
    raise exception 'CONFLITTO';
  end if;
  return nuovo;
end $$;

revoke execute on function public.salva_archivio(jsonb, bigint) from public, anon;
grant execute on function public.salva_archivio(jsonb, bigint) to authenticated;

-- Eliminazione dell'account da parte dell'utente stesso (diritto alla cancellazione, GDPR art. 17).
-- L'archivio viene cancellato a cascata.
create or replace function public.elimina_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'non autenticato';
  end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on function public.elimina_account() from public, anon;
grant execute on function public.elimina_account() to authenticated;

-- Registro degli invii email delle fatture (usato dalla funzione "invia-fattura" per limitare gli abusi).
create table if not exists public.invii_email (
  id           bigint generated always as identity primary key,
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  destinatario text not null,
  creato       timestamptz not null default now()
);
create index if not exists invii_email_user_creato on public.invii_email (user_id, creato);
alter table public.invii_email enable row level security;
revoke all on public.invii_email from anon, authenticated;

-- Registra un invio; fallisce con LIMITE se l'utente ha già inviato 50 email nelle ultime 24 ore.
create or replace function public.registra_invio_email(p_dest text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'non autenticato';
  end if;
  if (select count(*) from public.invii_email where user_id = auth.uid() and creato > now() - interval '24 hours') >= 50 then
    raise exception 'LIMITE';
  end if;
  insert into public.invii_email (user_id, destinatario) values (auth.uid(), p_dest);
end $$;

revoke execute on function public.registra_invio_email(text) from public, anon;
grant execute on function public.registra_invio_email(text) to authenticated;

-- Usata dall'automazione GitHub "keepalive" per evitare la pausa del progetto gratuito dopo 7 giorni di inattività.
create or replace function public.ping()
returns timestamptz
language sql
stable
set search_path = ''
as $$ select now() $$;
revoke execute on function public.ping() from public;
grant execute on function public.ping() to anon, authenticated;
