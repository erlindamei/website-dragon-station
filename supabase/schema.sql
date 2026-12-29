-- Dragon Station — skema database Supabase
-- Jalankan sekali di Supabase Dashboard > SQL Editor > Run.
-- Aman dijalankan ulang: tabel dibuat bila belum ada, data bilik diperbarui.

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

-- ---------------------------------------------------------------------------
-- Pengaturan operasional (angka kebijakan masih bisa diubah admin/pemilik)
-- ---------------------------------------------------------------------------
create table if not exists public.settings (
  key text primary key,
  value text not null,
  description text,
  updated_at timestamptz not null default now()
);

insert into public.settings (key, value, description) values
  ('max_advance_days', '90', 'Batas pemesanan di muka (hari). Sesuaikan dengan keputusan pemilik.'),
  ('late_tolerance_minutes', '15', 'Toleransi keterlambatan sebelum batal otomatis (menit). Menunggu konfirmasi pemilik.'),
  ('arrive_before_minutes', '10', 'Anjuran tiba sebelum jadwal (menit). Menunggu konfirmasi pemilik.')
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- Bilik / unit
-- ---------------------------------------------------------------------------
create table if not exists public.rooms (
  id text primary key,
  package_id text not null,
  label text not null,
  tier text not null check (tier in ('Reguler', 'Extra', 'Deluxe', 'Suite')),
  console text not null,
  hourly_rate integer not null check (hourly_rate > 0),
  is_active boolean not null default true,
  sort_order integer not null default 0
);

insert into public.rooms (id, package_id, label, tier, console, hourly_rate, sort_order) values
  ('regular-ps3-1', 'regular-ps3', 'Reguler PS3 · 1', 'Reguler', 'PlayStation 3', 6000, 1),
  ('regular-ps3-2', 'regular-ps3', 'Reguler PS3 · 2', 'Reguler', 'PlayStation 3', 6000, 2),
  ('regular-ps3-3', 'regular-ps3', 'Reguler PS3 · 3', 'Reguler', 'PlayStation 3', 6000, 3),
  ('regular-ps4-1', 'regular-ps4', 'Reguler PS4 · 1', 'Reguler', 'PlayStation 4', 8000, 4),
  ('regular-ps4-2', 'regular-ps4', 'Reguler PS4 · 2', 'Reguler', 'PlayStation 4', 8000, 5),
  ('regular-ps4-3', 'regular-ps4', 'Reguler PS4 · 3', 'Reguler', 'PlayStation 4', 8000, 6),
  ('extra-ps3-1', 'extra-ps3', 'Extra PS3 · 1', 'Extra', 'PlayStation 3', 8000, 7),
  ('extra-ps4-1', 'extra-ps4', 'Extra PS4 · 1', 'Extra', 'PlayStation 4', 10000, 8),
  ('deluxe-ps3-1', 'deluxe-ps3', 'Deluxe PS3 · 1', 'Deluxe', 'PlayStation 3', 12000, 9),
  ('deluxe-ps3-2', 'deluxe-ps3', 'Deluxe PS3 · 2', 'Deluxe', 'PlayStation 3', 12000, 10),
  ('deluxe-ps4-1', 'deluxe-ps4', 'Deluxe PS4 · 1', 'Deluxe', 'PlayStation 4', 14000, 11),
  ('deluxe-ps4-2', 'deluxe-ps4', 'Deluxe PS4 · 2', 'Deluxe', 'PlayStation 4', 14000, 12),
  ('suite-ps5-1', 'suite-ps5', 'Suite PS5 · 1', 'Suite', 'PlayStation 5', 20000, 13)
on conflict (id) do update set
  package_id = excluded.package_id,
  label = excluded.label,
  tier = excluded.tier,
  console = excluded.console,
  hourly_rate = excluded.hourly_rate,
  sort_order = excluded.sort_order;

-- ---------------------------------------------------------------------------
-- Reservasi
-- Status mengikuti desain TA: langsung 'terkonfirmasi' setelah slot kosong,
-- tanpa DP dan tanpa menunggu persetujuan admin per reservasi.
-- ---------------------------------------------------------------------------
create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  room_id text not null references public.rooms (id),
  package_id text not null,
  customer_name text not null check (char_length(customer_name) between 2 and 80),
  phone text not null check (phone ~ '^08[0-9]{8,13}$'),
  service text not null default 'PlayStation',
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  duration_hours integer not null check (duration_hours between 1 and 12),
  booking_mode text not null default 'fixed' check (booking_mode in ('fixed', 'open')),
  estimated_total integer check (estimated_total is null or estimated_total >= 0),
  status text not null default 'terkonfirmasi'
    check (status in ('terkonfirmasi', 'checked_in', 'completed', 'cancelled', 'auto_cancelled')),
  source text not null default 'online' check (source in ('online', 'walk_in')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

-- Anti-double-booking di level database: satu bilik tidak bisa punya dua
-- reservasi aktif yang waktunya tumpang tindih, walau dikirim bersamaan.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'reservations_no_overlap'
  ) then
    alter table public.reservations
      add constraint reservations_no_overlap
      exclude using gist (
        room_id with =,
        tstzrange(starts_at, ends_at) with &&
      ) where (status in ('terkonfirmasi', 'checked_in'));
  end if;
end $$;

create index if not exists reservations_starts_at_idx
  on public.reservations (starts_at);
create index if not exists reservations_phone_status_idx
  on public.reservations (phone, status);

-- ---------------------------------------------------------------------------
-- Log pesan WhatsApp otomatis
-- ---------------------------------------------------------------------------
create table if not exists public.whatsapp_logs (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid references public.reservations (id) on delete set null,
  phone text not null,
  message_type text not null,
  message text not null,
  status text not null default 'pending'
    check (status in ('pending', 'sent', 'failed')),
  provider_response text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Keamanan: RLS menyala di semua tabel, akses publik seminimal mungkin.
-- Publik hanya boleh membaca daftar bilik. Data reservasi (nama + nomor WA)
-- tidak bisa dibaca publik; ketersediaan dibuka lewat fungsi terbatas di
-- bawah yang hanya mengembalikan bilik dan jam terisi.
-- ---------------------------------------------------------------------------
alter table public.settings enable row level security;
alter table public.rooms enable row level security;
alter table public.reservations enable row level security;
alter table public.whatsapp_logs enable row level security;

revoke all on public.settings from anon, authenticated;
revoke all on public.rooms from anon, authenticated;
revoke all on public.reservations from anon, authenticated;
revoke all on public.whatsapp_logs from anon, authenticated;

grant select on public.rooms to anon, authenticated;
grant select, insert, update, delete on public.reservations to authenticated;
grant select, insert, update, delete on public.whatsapp_logs to authenticated;
grant select, update on public.settings to authenticated;
grant update on public.rooms to authenticated;

drop policy if exists "rooms_public_read" on public.rooms;
create policy "rooms_public_read"
  on public.rooms for select
  to anon, authenticated
  using (is_active);

-- Admin adalah user Supabase Auth dengan app_metadata.role = 'admin'.
grant select, update on public.reservations to authenticated;
grant select, update on public.whatsapp_logs to authenticated;
grant select, update on public.settings to authenticated;
grant update on public.rooms to authenticated;

drop policy if exists "reservations_admin_all" on public.reservations;
create policy "reservations_admin_all"
  on public.reservations for all
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "whatsapp_logs_admin_all" on public.whatsapp_logs;
create policy "whatsapp_logs_admin_all"
  on public.whatsapp_logs for all
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "settings_admin_all" on public.settings;
create policy "settings_admin_all"
  on public.settings for all
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "rooms_admin_update" on public.rooms;
create policy "rooms_admin_update"
  on public.rooms for update
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- ---------------------------------------------------------------------------
-- Ketersediaan publik: hanya bilik + jam terisi, tanpa nama/nomor pelanggan.
-- ---------------------------------------------------------------------------
create or replace function public.get_availability(p_date date)
returns table (
  room_id text,
  package_id text,
  starts_at timestamptz,
  ends_at timestamptz,
  status text
)
language sql
security definer
set search_path = public
as $$
  select r.room_id, r.package_id, r.starts_at, r.ends_at, r.status
  from public.reservations r
  where r.status in ('terkonfirmasi', 'checked_in')
    and r.starts_at < ((p_date + 1)::timestamp at time zone 'Asia/Jakarta')
    and r.ends_at > (p_date::timestamp at time zone 'Asia/Jakarta')
  order by r.starts_at;
$$;

revoke all on function public.get_availability(date) from public;
grant execute on function public.get_availability(date) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Buat reservasi: semua validasi dan hitung harga di server/database.
-- Harga tidak dipercaya dari browser; diambil dari tabel rooms.
-- Satu nomor WhatsApp hanya boleh punya satu reservasi aktif mendatang.
-- ---------------------------------------------------------------------------
create or replace function public.create_reservation(
  p_customer_name text,
  p_phone text,
  p_package_id text,
  p_room_id text,
  p_start_at timestamptz,
  p_duration_hours integer,
  p_booking_mode text default 'fixed'
)
returns table (
  id uuid,
  code text,
  estimated_total integer,
  status text
)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_name text := btrim(coalesce(p_customer_name, ''));
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  v_room public.rooms%rowtype;
  v_max_advance integer;
  v_ends_at timestamptz;
  v_code text;
  v_id uuid;
  v_total integer;
begin
  if left(v_phone, 2) = '62' then
    v_phone := '0' || substr(v_phone, 3);
  end if;

  if char_length(v_name) < 2 or char_length(v_name) > 80 then
    raise exception 'Masukkan nama lengkap yang valid.';
  end if;
  if v_phone !~ '^08[0-9]{8,13}$' then
    raise exception 'Masukkan nomor WhatsApp Indonesia yang valid.';
  end if;
  if p_duration_hours is null or p_duration_hours < 1 or p_duration_hours > 12 then
    raise exception 'Durasi harus antara 1 sampai 12 jam.';
  end if;
  if p_booking_mode not in ('fixed', 'open') then
    raise exception 'Mode reservasi tidak valid.';
  end if;

  select * into v_room
  from public.rooms
  where rooms.id = p_room_id and rooms.package_id = p_package_id and rooms.is_active;

  if not found then
    raise exception 'Pilih bilik yang sesuai dengan paket.';
  end if;

  select coalesce((select value::integer from public.settings where key = 'max_advance_days'), 90)
    into v_max_advance;

  if p_start_at < now() - interval '5 minutes' then
    raise exception 'Pilih jadwal yang belum lewat.';
  end if;
  if p_start_at > now() + make_interval(days => v_max_advance) then
    raise exception 'Pilih jadwal dalam % hari ke depan.', v_max_advance;
  end if;

  if exists (
    select 1 from public.reservations
    where phone = v_phone
      and status in ('terkonfirmasi', 'checked_in')
      and ends_at > now()
  ) then
    raise exception 'Nomor WhatsApp ini masih memiliki reservasi aktif. Selesaikan atau batalkan dulu reservasi tersebut.';
  end if;

  v_ends_at := p_start_at + make_interval(hours => p_duration_hours);
  v_total := case when p_booking_mode = 'open' then null
                  else v_room.hourly_rate * p_duration_hours end;
  v_code := 'DS-' || to_char(p_start_at at time zone 'Asia/Jakarta', 'YYYYMMDD')
            || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  begin
    insert into public.reservations (
      code, room_id, package_id, customer_name, phone,
      starts_at, ends_at, duration_hours, booking_mode,
      estimated_total, status, source
    ) values (
      v_code, v_room.id, v_room.package_id, v_name, v_phone,
      p_start_at, v_ends_at, p_duration_hours, p_booking_mode,
      v_total, 'terkonfirmasi', 'online'
    )
    returning reservations.id into v_id;
  exception
    when exclusion_violation then
      raise exception 'Slot bilik tersebut baru saja dipesan pelanggan lain. Pilih jam atau bilik lain.';
  end;

  return query select v_id, v_code, v_total, 'terkonfirmasi'::text;
end;
$$;

revoke all on function public.create_reservation(text, text, text, text, timestamptz, integer, text) from public;
grant execute on function public.create_reservation(text, text, text, text, timestamptz, integer, text)
  to anon, authenticated;
