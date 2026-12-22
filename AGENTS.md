# website-dragon-station

Website reservasi Dragon Station (rental PlayStation 24 jam, Nganjuk).
Frontend Next.js + React + TypeScript + Tailwind CSS, database Supabase
(PostgreSQL, region Singapore). Desain awal dari Figma Make.

- Skema database: `supabase/schema.sql` (jalankan di Supabase SQL Editor).
- Reservasi langsung berstatus `terkonfirmasi` setelah slot kosong:
  tanpa DP, tanpa menunggu persetujuan admin, bayar di tempat.
- Data pelanggan (nama, nomor WhatsApp) tidak boleh dibuka ke publik;
  ketersediaan publik hanya lewat RPC `get_availability`.
- Tarif dan daftar 13 bilik ada di `src/lib/booking-config.ts` dan tabel
  `rooms`; keduanya harus selalu sama.
- Env yang dibutuhkan: lihat `.env.example`. Publishable key aman untuk
  publik; secret/service_role key tidak boleh masuk repo atau frontend.
- Panel admin ada di `/admin` (login Supabase Auth, hak admin lewat
  `app_metadata.role = 'admin'`); opsi durasi Open tidak ditawarkan
  di reservasi online agar bilik tidak terkunci 12 jam.
