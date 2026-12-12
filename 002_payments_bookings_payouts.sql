-- Zara GCE Academy: validated booking, Flutterwave collections and tutor payouts.
create extension if not exists btree_gist;
alter table public.payments add column if not exists tx_ref text unique;
alter table public.payments add column if not exists provider_transaction_id text unique;

-- XAF has no fractional unit for these local lesson and payout flows.
do $$ begin
 if not exists (select 1 from pg_constraint where conname='tutor_profiles_xaf_whole_rate') then
  alter table public.tutor_profiles add constraint tutor_profiles_xaf_whole_rate check(currency <> 'XAF' or hourly_rate=trunc(hourly_rate));
 end if;
end $$;

alter table public.bookings drop constraint if exists bookings_tutor_no_overlap;
alter table public.bookings add constraint bookings_tutor_no_overlap
 exclude using gist (tutor_id with =, tstzrange(starts_at, starts_at + interval '60 minutes', '[)') with &&)
 where (status in ('pending','confirmed'));

create table if not exists public.tutor_payout_accounts (
 tutor_id uuid primary key references public.profiles(id) on delete cascade,
 provider text not null check(provider in ('MTN','ORANGE')),
 account_number text not null,
 beneficiary_name text not null,
 country text not null default 'CM' check(country='CM'),
 updated_at timestamptz not null default now()
);
create table if not exists public.tutor_payouts (
 id uuid primary key default gen_random_uuid(), booking_id uuid not null unique references public.bookings(id),
 tutor_id uuid not null references public.profiles(id), amount numeric(12,2) not null check(amount>0),
 currency text not null check(currency='XAF'), provider_reference text not null unique,
 provider_transfer_id text unique, status text not null default 'processing' check(status in ('processing','successful','failed')),
 failure_reason text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.tutor_payout_accounts enable row level security;
alter table public.tutor_payouts enable row level security;
create policy "tutor manages own payout account" on public.tutor_payout_accounts for all
 using(tutor_id=auth.uid() or public.is_admin()) with check(tutor_id=auth.uid() or public.is_admin());
create policy "tutor and admin read payouts" on public.tutor_payouts for select using(tutor_id=auth.uid() or public.is_admin());
grant select,insert,update on public.tutor_payout_accounts to authenticated;
grant select on public.tutor_payouts to authenticated;

create or replace function public.create_paid_booking(p_tutor_id uuid,p_subject_id uuid,p_starts_at timestamptz)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_student uuid:=auth.uid(); v_booking uuid; v_rate numeric(12,2); v_currency text;
begin
 if v_student is null then raise exception 'Authentication required'; end if;
 with stale_bookings as (
  update public.bookings set status='cancelled' where status='pending' and created_at < now()-interval '45 minutes' returning id
 )
 update public.payments set status='failed' where booking_id in (select id from stale_bookings) and status='pending';
 if p_starts_at<=now() or p_starts_at>now()+interval '90 days' then raise exception 'Choose a lesson within the next 90 days'; end if;
 if not exists(select 1 from public.profiles where id=v_student and role='student') then raise exception 'Only student accounts can book lessons'; end if;
 select hourly_rate,currency into v_rate,v_currency from public.tutor_profiles where user_id=p_tutor_id and verified=true and accepting_students=true;
 if v_rate is null then raise exception 'Tutor is not available for booking'; end if;
 if v_currency='XAF' and v_rate<>trunc(v_rate) then raise exception 'XAF lesson rates must be whole francs'; end if;
 if not exists(select 1 from public.tutor_subjects where tutor_id=p_tutor_id and subject_id=p_subject_id) then raise exception 'Tutor does not teach this subject'; end if;
 if not exists(select 1 from public.subjects where id=p_subject_id and active=true) then raise exception 'Subject is not available'; end if;
 insert into public.bookings(student_id,tutor_id,subject_id,starts_at,duration_minutes,student_currency,amount,status)
 values(v_student,p_tutor_id,p_subject_id,p_starts_at,60,v_currency,v_rate,'pending') returning id into v_booking;
 return v_booking;
exception when exclusion_violation then raise exception 'This tutor already has a lesson during that time';
end; $$;
revoke all on function public.create_paid_booking(uuid,uuid,timestamptz) from public;
grant execute on function public.create_paid_booking(uuid,uuid,timestamptz) to authenticated;
revoke insert,update,delete on public.payments from anon,authenticated;
revoke insert,update,delete on public.tutor_payouts from anon,authenticated;

create table if not exists public.tutor_applications (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 biography text not null check(length(biography) between 80 and 4000),
 qualifications text not null check(length(qualifications) between 5 and 2000),
 hourly_rate numeric(12,2) not null check(hourly_rate>0),
 currency text not null check(currency in ('XAF','USD','EUR','GBP')),
 subject_ids uuid[] not null check(cardinality(subject_ids)>0),
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 check(currency <> 'XAF' or hourly_rate=trunc(hourly_rate)),
 reviewed_at timestamptz,
 created_at timestamptz not null default now()
);
create unique index if not exists tutor_applications_one_pending_per_user on public.tutor_applications(user_id) where status='pending';
alter table public.tutor_applications enable row level security;
create policy "applicant creates own tutor application" on public.tutor_applications for insert
 with check(user_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='student'));
create policy "applicant or admin reads application" on public.tutor_applications for select
 using(user_id=auth.uid() or public.is_admin());
grant select,insert on public.tutor_applications to authenticated;

create or replace function public.review_tutor_application(p_application_id uuid,p_approve boolean)
returns void language plpgsql security definer set search_path=public as $$
declare v_app public.tutor_applications%rowtype; v_subject uuid;
begin
 if not public.is_admin() then raise exception 'Administrator access required'; end if;
 select * into v_app from public.tutor_applications where id=p_application_id for update;
 if not found or v_app.status<>'pending' then raise exception 'Application is not pending'; end if;
 if p_approve then
  if exists(select 1 from unnest(v_app.subject_ids) as u(subject_id) left join public.subjects s on s.id=u.subject_id where s.id is null or s.active=false) then
   raise exception 'Application contains an invalid or inactive subject';
  end if;
  update public.profiles set role='tutor' where id=v_app.user_id;
  insert into public.tutor_profiles(user_id,biography,qualifications,hourly_rate,currency,verified,accepting_students)
  values(v_app.user_id,v_app.biography,v_app.qualifications,v_app.hourly_rate,v_app.currency,true,true)
  on conflict(user_id) do nothing;
  foreach v_subject in array v_app.subject_ids loop
   insert into public.tutor_subjects(tutor_id,subject_id) values(v_app.user_id,v_subject) on conflict do nothing;
  end loop;
  update public.tutor_applications set status='approved',reviewed_at=now() where id=p_application_id;
 else
  update public.tutor_applications set status='rejected',reviewed_at=now() where id=p_application_id;
 end if;
end; $$;
revoke all on function public.review_tutor_application(uuid,boolean) from public;
grant execute on function public.review_tutor_application(uuid,boolean) to authenticated;
