-- Menunggu Verifikasi: reservasi online baru berstatus menunggu_verifikasi.
-- Slot tetap ditahan. Admin mengirim chat WhatsApp ke customer; setelah chat
-- diterima customer, admin mengubah status menjadi terkonfirmasi di panel.
-- Jalankan sekali di Supabase Dashboard > SQL Editor > Run.
-- File ini sekalian memuat aturan Deluxe/karaoke Ruang 1, jadi cukup jalankan
-- file ini (tidak perlu menjalankan deluxe-karaoke-ruang-1.sql terpisah).

alter table public.reservations drop constraint if exists reservations_status_check;
alter table public.reservations add constraint reservations_status_check
  check (status in ('menunggu_verifikasi', 'terkonfirmasi', 'checked_in',
                    'completed', 'cancelled', 'auto_cancelled', 'gagal_verifikasi'));

alter table public.reservations drop constraint if exists reservations_no_overlap;
alter table public.reservations add constraint reservations_no_overlap
  exclude using gist (room_id with =, tstzrange(starts_at, ends_at) with &&)
  where (status in ('menunggu_verifikasi', 'terkonfirmasi', 'checked_in'));

create or replace function public.get_availability(p_date date)
returns table (room_id text, package_id text, starts_at timestamptz, ends_at timestamptz, status text)
language sql security definer set search_path = public as $$
  select r.room_id, r.package_id, r.starts_at, r.ends_at, r.status
  from public.reservations r
  where r.status in ('menunggu_verifikasi', 'terkonfirmasi', 'checked_in')
    and r.starts_at < ((p_date + 1)::timestamp at time zone 'Asia/Jakarta')
    and r.ends_at > (p_date::timestamp at time zone 'Asia/Jakarta')
  order by r.starts_at;
$$;
revoke all on function public.get_availability(date) from public;
grant execute on function public.get_availability(date) to anon, authenticated;

update public.rooms set label = 'Deluxe 1' where id = 'deluxe-ps3-1';
update public.rooms set label = 'Deluxe 2' where id = 'deluxe-ps3-2';
update public.rooms set label = 'Deluxe 3' where id = 'deluxe-ps4-1';
update public.rooms set label = 'Deluxe 4' where id = 'deluxe-ps4-2';

create or replace function public.create_reservation(
  p_customer_name text,
  p_phone text,
  p_package_id text,
  p_room_id text,
  p_start_at timestamptz,
  p_duration_hours integer,
  p_booking_mode text default 'fixed',
  p_service text default 'PlayStation'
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
  where rooms.id = p_room_id and rooms.is_active
    and (rooms.package_id = p_package_id
         or (rooms.tier = 'Deluxe' and p_package_id in ('deluxe-ps3', 'deluxe-ps4')));

  if not found then
    raise exception 'Pilih bilik yang sesuai dengan paket.';
  end if;

  if v_room.tier = 'Deluxe' and coalesce(p_service, '') like '%Karaoke%'
     and v_room.id <> 'deluxe-ps3-1' then
    raise exception 'Karaoke hanya tersedia di Ruang Deluxe 1.';
  end if;

  select coalesce((select value::integer from public.settings where key = 'max_advance_days'), 7)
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
      and status in ('menunggu_verifikasi', 'terkonfirmasi', 'checked_in')
      and ends_at > now()
  ) then
    raise exception 'Nomor WhatsApp ini masih memiliki reservasi aktif. Selesaikan atau batalkan dulu reservasi tersebut.';
  end if;

  v_ends_at := p_start_at + make_interval(hours => p_duration_hours);
  v_total := case
    when p_booking_mode = 'open' then null
    when v_room.tier = 'Deluxe' and p_service = 'Netflix' then 10000 * p_duration_hours
    when v_room.tier = 'Deluxe' and p_service in ('Karaoke', 'Netflix + Karaoke', 'PlayStation + Netflix + Karaoke') then 15000 * p_duration_hours
    when p_package_id = 'deluxe-ps3' then 12000 * p_duration_hours
    when p_package_id = 'deluxe-ps4' then 14000 * p_duration_hours
    else v_room.hourly_rate * p_duration_hours
  end;
  v_code := 'DS-' || to_char(p_start_at at time zone 'Asia/Jakarta', 'YYYYMMDD')
            || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  begin
    insert into public.reservations (
      code, room_id, package_id, customer_name, phone, service,
      starts_at, ends_at, duration_hours, booking_mode,
      estimated_total, status, source
    ) values (
      v_code, v_room.id, p_package_id, v_name, v_phone, coalesce(nullif(btrim(p_service), ''), 'PlayStation'),
      p_start_at, v_ends_at, p_duration_hours, p_booking_mode,
      v_total, 'menunggu_verifikasi', 'online'
    )
    returning reservations.id into v_id;
  exception
    when exclusion_violation then
      raise exception 'Slot bilik tersebut baru saja dipesan pelanggan lain. Pilih jam atau bilik lain.';
  end;

  return query select v_id, v_code, v_total, 'menunggu_verifikasi'::text;
end;
$$;


revoke all on function public.create_reservation(text, text, text, text, timestamptz, integer, text, text) from public;
grant execute on function public.create_reservation(text, text, text, text, timestamptz, integer, text, text)
  to anon, authenticated;


-- Batas booking 7 hari ke depan (keputusan Erlinda, 2 Jan 2027).
insert into public.settings (key, value) values ('max_advance_days', '7')
on conflict (key) do update set value = '7';

-- Nama bilik: Reguler 1-6, Extra 1-2, Deluxe 1-4, Suite (2 Jan 2027).
update public.rooms set label = 'Reguler 1' where id = 'regular-ps3-1';
update public.rooms set label = 'Reguler 2' where id = 'regular-ps3-2';
update public.rooms set label = 'Reguler 3' where id = 'regular-ps3-3';
update public.rooms set label = 'Reguler 4' where id = 'regular-ps4-1';
update public.rooms set label = 'Reguler 5' where id = 'regular-ps4-2';
update public.rooms set label = 'Reguler 6' where id = 'regular-ps4-3';
update public.rooms set label = 'Extra 1' where id = 'extra-ps3-1';
update public.rooms set label = 'Extra 2' where id = 'extra-ps4-1';
update public.rooms set label = 'Suite' where id = 'suite-ps5-1';
