-- Perbaikan error 401 di dashboard admin:
-- tabel reservasi belum memberi izin akses ke pengguna login (authenticated).
-- RLS tetap membatasi: hanya akun dengan app_metadata.role = 'admin' yang bisa.
-- Jalankan sekali di Supabase Dashboard > SQL Editor > Run.

grant select, insert, update, delete on public.reservations to authenticated;
grant select, insert, update, delete on public.whatsapp_logs to authenticated;
grant select, update on public.settings to authenticated;
grant update on public.rooms to authenticated;
