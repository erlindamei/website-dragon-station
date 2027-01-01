-- Order makanan & minuman dari bilik.
-- Jalankan sekali di Supabase Dashboard > SQL Editor > Run.
-- Menu contoh di bawah WAJIB diganti daftar menu & harga asli Dragon Station
-- (bisa diubah dari panel admin setelah SQL ini jalan).

create table if not exists public.menu_items (
  id text primary key,
  name text not null,
  category text not null check (category in ('Makanan', 'Minuman', 'Snack')),
  price integer not null check (price > 0),
  is_available boolean not null default true,
  sort_order integer not null default 0
);

insert into public.menu_items (id, name, category, price, sort_order) values
  ('contoh-mie', 'Mie Instan (contoh)', 'Makanan', 10000, 1),
  ('contoh-nasi', 'Nasi Ayam (contoh)', 'Makanan', 15000, 2),
  ('contoh-es-teh', 'Es Teh (contoh)', 'Minuman', 5000, 3),
  ('contoh-kopi', 'Kopi (contoh)', 'Minuman', 8000, 4),
  ('contoh-keripik', 'Keripik (contoh)', 'Snack', 7000, 5)
on conflict (id) do nothing;

create table if not exists public.food_orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  room_id text not null references public.rooms (id),
  customer_name text not null check (char_length(customer_name) between 2 and 80),
  phone text not null check (phone ~ '^08[0-9]{8,13}$'),
  items jsonb not null,
  note text,
  total integer not null check (total >= 0),
  payment_method text not null default 'cash' check (payment_method in ('qris', 'cash')),
  payment_status text not null default 'belum_bayar'
    check (payment_status in ('belum_bayar', 'menunggu_konfirmasi', 'lunas')),
  status text not null default 'menunggu'
    check (status in ('menunggu', 'disiapkan', 'diantar', 'selesai', 'dibatalkan')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.food_orders add column if not exists payment_method text not null default 'cash';
alter table public.food_orders add column if not exists payment_status text not null default 'belum_bayar';

alter table public.menu_items enable row level security;
alter table public.food_orders enable row level security;

drop policy if exists menu_public_read on public.menu_items;
create policy menu_public_read on public.menu_items for select using (true);
drop policy if exists menu_admin_all on public.menu_items;
create policy menu_admin_all on public.menu_items for all
  using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin')
  with check (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin');
drop policy if exists food_orders_admin_all on public.food_orders;
create policy food_orders_admin_all on public.food_orders for all
  using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin')
  with check (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin');

grant select on public.menu_items to anon, authenticated;
grant insert, update, delete on public.menu_items to authenticated;
grant select, insert, update, delete on public.food_orders to authenticated;

create or replace function public.create_food_order(
  p_room_id text,
  p_customer_name text,
  p_phone text,
  p_items jsonb,
  p_note text default null,
  p_payment_method text default 'cash'
)
returns table (id uuid, code text, total integer, status text)
language plpgsql security definer set search_path = public as $$
declare
  v_name text := btrim(coalesce(p_customer_name, ''));
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  v_items jsonb := '[]'::jsonb;
  v_total integer := 0;
  v_item jsonb;
  v_menu public.menu_items%rowtype;
  v_qty integer;
  v_code text;
  v_id uuid;
begin
  if left(v_phone, 2) = '62' then v_phone := '0' || substr(v_phone, 3); end if;
  if char_length(v_name) < 2 or char_length(v_name) > 80 then
    raise exception 'Masukkan nama lengkap yang valid.';
  end if;
  if v_phone !~ '^08[0-9]{8,13}$' then
    raise exception 'Masukkan nomor WhatsApp Indonesia yang valid.';
  end if;
  if not exists (select 1 from public.rooms where rooms.id = p_room_id and rooms.is_active) then
    raise exception 'Pilih bilik yang valid.';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Pilih minimal satu menu.';
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := coalesce((v_item ->> 'qty')::integer, 0);
    if v_qty < 1 or v_qty > 20 then
      raise exception 'Jumlah pesanan tidak valid.';
    end if;
    select * into v_menu from public.menu_items
      where menu_items.id = v_item ->> 'id' and menu_items.is_available;
    if not found then
      raise exception 'Ada menu yang habis atau tidak tersedia. Periksa lagi pesananmu.';
    end if;
    v_total := v_total + v_menu.price * v_qty;
    v_items := v_items || jsonb_build_object(
      'id', v_menu.id, 'name', v_menu.name, 'price', v_menu.price, 'qty', v_qty);
  end loop;

  v_code := 'ORD-' || to_char(now() at time zone 'Asia/Jakarta', 'YYYYMMDD')
            || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
  if coalesce(p_payment_method, 'cash') not in ('qris', 'cash') then
    raise exception 'Metode pembayaran tidak valid.';
  end if;
  insert into public.food_orders (code, room_id, customer_name, phone, items, note, total, payment_method, payment_status)
  values (v_code, p_room_id, v_name, v_phone, v_items,
          nullif(btrim(coalesce(p_note, '')), ''), v_total,
          coalesce(p_payment_method, 'cash'),
          case when p_payment_method = 'qris' then 'menunggu_konfirmasi' else 'belum_bayar' end)
  returning food_orders.id into v_id;
  return query select v_id, v_code, v_total, 'menunggu'::text;
end;
$$;
drop function if exists public.create_food_order(text, text, text, jsonb, text);
revoke all on function public.create_food_order(text, text, text, jsonb, text, text) from public;
grant execute on function public.create_food_order(text, text, text, jsonb, text, text) to anon, authenticated;

create or replace function public.get_food_order_status(p_code text)
returns table (code text, status text, total integer)
language sql security definer set search_path = public as $$
  select o.code, o.status, o.total from public.food_orders o where o.code = p_code;
$$;
revoke all on function public.get_food_order_status(text) from public;
grant execute on function public.get_food_order_status(text) to anon, authenticated;
