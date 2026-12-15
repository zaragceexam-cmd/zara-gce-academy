create extension if not exists pgcrypto;

create type public.account_role as enum ('student','tutor','admin');
create type public.booking_status as enum ('pending','confirmed','completed','cancelled','refunded');
create type public.exam_level as enum ('GCE O/L','GCE A/L','Both');

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null default '',
 email text,
 role public.account_role not null default 'student',
 country text,
 preferred_currency text not null default 'XAF' check (preferred_currency in ('XAF','USD','EUR','GBP')),
 created_at timestamptz not null default now()
);

create table public.subjects (
 id uuid primary key default gen_random_uuid(),
 name text not null,
 exam_level public.exam_level not null default 'Both',
 active boolean not null default true,
 created_at timestamptz not null default now(),
 unique(name,exam_level)
);

create table public.tutor_profiles (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 biography text,
 qualifications text,
 hourly_rate numeric(12,2) not null check(hourly_rate > 0),
 currency text not null default 'XAF' check(currency in ('XAF','USD','EUR','GBP')),
 verified boolean not null default false,
 accepting_students boolean not null default false,
 created_at timestamptz not null default now()
);

create table public.tutor_subjects (
 tutor_id uuid not null references public.tutor_profiles(user_id) on delete cascade,
 subject_id uuid not null references public.subjects(id) on delete cascade,
 primary key(tutor_id,subject_id)
);

create table public.bookings (
 id uuid primary key default gen_random_uuid(),
 student_id uuid not null references public.profiles(id),
 tutor_id uuid not null references public.tutor_profiles(user_id),
 subject_id uuid not null references public.subjects(id),
 starts_at timestamptz not null,
 duration_minutes integer not null default 60 check(duration_minutes = 60),
 student_currency text not null check(student_currency in ('XAF','USD','EUR','GBP')),
 amount numeric(12,2) not null check(amount > 0),
 status public.booking_status not null default 'pending',
 created_at timestamptz not null default now()
);

create table public.payments (
 id uuid primary key default gen_random_uuid(),
 booking_id uuid not null unique references public.bookings(id),
 amount numeric(12,2) not null check(amount > 0),
 currency text not null check(currency in ('XAF','USD','EUR','GBP')),
 academy_commission numeric(12,2),
 tutor_earnings numeric(12,2),
 provider_reference text unique,
 status text not null default 'pending' check(status in ('pending','paid','failed','refunded')),
 created_at timestamptz not null default now()
);

create table public.reviews (
 id uuid primary key default gen_random_uuid(),
 booking_id uuid not null unique references public.bookings(id),
 student_id uuid not null references public.profiles(id),
 tutor_id uuid not null references public.tutor_profiles(user_id),
 rating integer not null check(rating between 1 and 5),
 comment text,
 created_at timestamptz not null default now()
);

create table public.platform_settings (
 setting_key text primary key,
 setting_value jsonb not null,
 updated_at timestamptz not null default now()
);

create index bookings_student_idx on public.bookings(student_id,starts_at desc);
create index bookings_tutor_idx on public.bookings(tutor_id,starts_at desc);
create index payments_created_idx on public.payments(created_at desc);
create index tutor_profiles_verified_idx on public.tutor_profiles(verified,accepting_students);

insert into public.platform_settings(setting_key,setting_value) values
 ('commission_rate','20'::jsonb),
 ('default_lesson_duration','60'::jsonb),
 ('supported_currencies','["XAF","USD","EUR","GBP"]'::jsonb),
 ('reporting_currency','"XAF"'::jsonb)
on conflict(setting_key) do nothing;

-- Create a profile on signup. Role is deliberately forced to student here:
-- tutor applicants must be promoted through a controlled application workflow.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
 insert into public.profiles(id,full_name,email,role,country)
 values (
  new.id,
  coalesce(new.raw_user_meta_data->>'full_name',''),
  new.email,
  'student',
  new.raw_user_meta_data->>'country'
 )
 on conflict(id) do nothing;
 return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path=public
as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role='admin');
$$;

-- Authenticated users cannot promote themselves or change their account role.
-- Trusted SQL editor/service-role operations can provision or promote accounts.
create or replace function public.prevent_self_role_change()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
 if new.role is distinct from old.role and auth.uid() is not null
    and not public.is_admin() then
   raise exception 'Only an administrator can change account roles';
 end if;
 return new;
end;
$$;

create trigger protect_profile_role
before update on public.profiles
for each row execute procedure public.prevent_self_role_change();

alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.tutor_profiles enable row level security;
alter table public.tutor_subjects enable row level security;
alter table public.bookings enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;
alter table public.platform_settings enable row level security;

-- Profiles: users can read/update their own basic profile; admins can read all.
create policy "profiles read self or admin" on public.profiles for select
 using (id=auth.uid() or public.is_admin());
create policy "profiles update self or admin" on public.profiles for update
 using (id=auth.uid() or public.is_admin())
 with check ((id=auth.uid() and role <> 'admin') or public.is_admin());

-- Subjects are public to read; only admins manage catalogue.
create policy "subjects public read" on public.subjects for select using (active or public.is_admin());
create policy "subjects admin manage" on public.subjects for all
 using(public.is_admin()) with check(public.is_admin());

-- Public directory exposes only verified tutors accepting students.
create policy "public verified tutor directory" on public.tutor_profiles for select
 using(verified and accepting_students or user_id=auth.uid() or public.is_admin());
create policy "tutor owns profile" on public.tutor_profiles for insert
 with check(user_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='tutor'));
create policy "tutor update own profile" on public.tutor_profiles for update
 using(user_id=auth.uid() or public.is_admin())
 with check((user_id=auth.uid() and verified=false) or public.is_admin());

create policy "tutor subjects public read" on public.tutor_subjects for select using(true);
create policy "tutor subjects owner manage" on public.tutor_subjects for all
 using(tutor_id=auth.uid() or public.is_admin())
 with check(tutor_id=auth.uid() or public.is_admin());

-- Bookings are visible to their student, assigned tutor, or admin.
create policy "booking participants read" on public.bookings for select
 using(student_id=auth.uid() or tutor_id=auth.uid() or public.is_admin());
-- No direct client booking writes are enabled in this foundation.
-- Add a validated server-side booking RPC before opening booking creation.
create policy "admin manages bookings" on public.bookings for all
 using(public.is_admin()) with check(public.is_admin());

-- Payments are read-only to participants; creation/update belongs to trusted server webhook.
create policy "payment participants read" on public.payments for select
 using(public.is_admin() or exists(
  select 1 from public.bookings b where b.id=booking_id and (b.student_id=auth.uid() or b.tutor_id=auth.uid())
 ));

create policy "reviews public read" on public.reviews for select using(true);
create policy "student review completed booking" on public.reviews for insert
 with check(student_id=auth.uid() and exists(
  select 1 from public.bookings b where b.id=booking_id and b.student_id=auth.uid() and b.tutor_id=tutor_id and b.status='completed'
 ));

create policy "settings read authenticated" on public.platform_settings for select
 using(auth.uid() is not null);
create policy "settings admin manage" on public.platform_settings for all
 using(public.is_admin()) with check(public.is_admin());

-- Seed the initial Cameroon GCE catalogue. Admins can expand and correct it.
insert into public.subjects(name,exam_level) values
 ('English Language','GCE O/L'),('English Literature','GCE O/L'),('French','GCE O/L'),
 ('Mathematics','GCE O/L'),('Additional Mathematics','GCE O/L'),('Economics','GCE O/L'),
 ('History','GCE O/L'),('Geography','GCE O/L'),('Commerce','GCE O/L'),
 ('Computer Science','GCE O/L'),('Citizenship Education','GCE O/L'),
 ('Biology','GCE O/L'),('Chemistry','GCE O/L'),('Physics','GCE O/L'),
 ('Religious Studies','GCE O/L'),('Food and Nutrition','GCE O/L'),
 ('Human Biology','GCE O/L'),('Agriculture','GCE O/L'),('Home Economics','GCE O/L'),
 ('English Language','GCE A/L'),('French','GCE A/L'),('Mathematics','GCE A/L'),
 ('Further Mathematics','GCE A/L'),('Economics','GCE A/L'),('History','GCE A/L'),
 ('Geography','GCE A/L'),('Literature in English','GCE A/L'),('Accounting','GCE A/L'),
 ('Biology','GCE A/L'),('Chemistry','GCE A/L'),('Physics','GCE A/L'),
 ('Pure Mathematics','GCE A/L'),('Applied Mathematics','GCE A/L'),
 ('Computer Science','GCE A/L'),('Sociology','GCE A/L'),('Geology','GCE A/L'),
 ('Food Science','GCE A/L'),('Religious Studies','GCE A/L'),('Law','GCE A/L')
on conflict(name,exam_level) do nothing;

grant usage on schema public to anon, authenticated;
grant select on public.subjects, public.tutor_profiles, public.tutor_subjects, public.reviews to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant insert, update, select on public.tutor_profiles, public.tutor_subjects to authenticated;
grant select, insert, update on public.bookings to authenticated; -- RLS permits writes to admins only until the booking RPC is implemented.
grant select on public.payments, public.platform_settings to authenticated;
grant insert on public.reviews to authenticated;
