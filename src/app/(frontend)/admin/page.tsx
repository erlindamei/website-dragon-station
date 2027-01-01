"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { packageOptions, roomOptions } from "@/lib/booking-config"

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ""
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || ""

type Reservation = {
  id: string
  code: string
  room_id: string
  package_id: string
  customer_name: string
  phone: string
  starts_at: string
  ends_at: string
  duration_hours: number
  estimated_total: number | null
  status: string
  source: string
  created_at: string
}

const STATUS_LABEL: Record<string, string> = {
  menunggu_verifikasi: "Menunggu Verifikasi",
  gagal_verifikasi: "Gagal Verifikasi",
  terkonfirmasi: "Terkonfirmasi",
  checked_in: "Sedang main",
  completed: "Selesai",
  cancelled: "Dibatalkan",
  auto_cancelled: "Batal otomatis",
}

function fmt(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export default function AdminPage() {
  const [token, setToken] = useState<string | null>(null)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [rows, setRows] = useState<Reservation[]>([])
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState<"aktif" | "semua">("aktif")
  const [showPassword, setShowPassword] = useState(false)
  const [menu, setMenu] = useState<"operasional" | "prediksi" | "promo" | "order">("operasional")
  const [walkInOpen, setWalkInOpen] = useState(false)
  const [waOpen, setWaOpen] = useState(false)
  const [waLogs, setWaLogs] = useState<any[]>([])
  const [orders, setOrders] = useState<any[]>([])
  const [menuItems, setMenuItems] = useState<any[]>([])
  const [promoTab, setPromoTab] = useState<"menunggu" | "aktif" | "riwayat">("menunggu")
  const [promoDecision, setPromoDecision] = useState<Record<string, string>>({})
  const [period, setPeriod] = useState<"hari" | "semua">("hari")
  const [wiRoom, setWiRoom] = useState<string>(roomOptions[0].id)
  const [wiName, setWiName] = useState("")
  const [wiPhone, setWiPhone] = useState("")
  const [wiDuration, setWiDuration] = useState(1)

  useEffect(() => {
    setToken(sessionStorage.getItem("ds-admin-token"))
  }, [])

  const load = useCallback(
    async (jwt: string) => {
      setLoading(true)
      setError("")
      try {
        const res = await fetch(
          `${SUPABASE_URL}/rest/v1/reservations?select=*&order=starts_at.asc&limit=200`,
          { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${jwt}` } },
        )
        if (!res.ok) {
          if (res.status === 401) {
            sessionStorage.removeItem("ds-admin-token")
            setToken(null)
            throw new Error("Sesi login sudah kedaluwarsa. Silakan login lagi.")
          }
          throw new Error(`Gagal memuat data (${res.status}).`)
        }
        setRows(await res.json())
      } catch (e) {
        setError(e instanceof Error ? e.message : "Gagal memuat data.")
      } finally {
        setLoading(false)
      }
    },
    [],
  )

  useEffect(() => {
    if (token) load(token)
  }, [token, load])

  async function login(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()
      if (!res.ok || !data.access_token) {
        throw new Error("Email atau kata sandi salah, atau akun belum dibuat.")
      }
      sessionStorage.setItem("ds-admin-token", data.access_token)
      setToken(data.access_token)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login gagal.")
    } finally {
      setLoading(false)
    }
  }

  async function setStatus(id: string, status: string) {
    if (!token) return
    const res = await fetch(`${SUPABASE_URL}/rest/v1/reservations?id=eq.${id}`, {
      method: "PATCH",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({ status }),
    })
    if (!res.ok) {
      setError(`Gagal mengubah status (${res.status}). Pastikan akunmu berhak admin.`)
      return
    }
    load(token)
  }

  const now = Date.now()
  const roomStatus = (roomId: string) => {
    const active = rows.find(
      (r) => r.room_id === roomId && ["menunggu_verifikasi", "terkonfirmasi", "checked_in"].includes(r.status) &&
        new Date(r.starts_at).getTime() <= now && new Date(r.ends_at).getTime() > now,
    )
    if (active) return active.status === "checked_in" ? "Terisi · Walk-in/Main" : active.status === "menunggu_verifikasi" ? "Menunggu Verifikasi" : "Terkonfirmasi"
    const upcoming = rows.find(
      (r) => r.room_id === roomId && ["menunggu_verifikasi", "terkonfirmasi"].includes(r.status) && new Date(r.starts_at).getTime() > now,
    )
    return upcoming ? `Reservasi ${fmt(upcoming.starts_at)}` : "Kosong"
  }
  const periodRows = useMemo(() => {
    if (period === "semua") return rows
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" })
    return rows.filter((r) => new Date(r.starts_at).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }) === today)
  }, [rows, period])
  const hourCounts = useMemo(() => {
    const counts = Array.from({ length: 24 }, () => 0)
    periodRows.forEach((r) => {
      const h = Number(new Date(r.starts_at).toLocaleString("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", hour12: false }))
      if (!Number.isNaN(h)) counts[h % 24] += 1
    })
    return counts
  }, [periodRows])
  const maxHour = Math.max(...hourCounts, 0)
  const busyHour = hourCounts.indexOf(maxHour)
  const quietHour = hourCounts.indexOf(Math.min(...hourCounts))
  const occupancy = Math.min(100, Math.round((periodRows.reduce((a, r) => a + r.duration_hours, 0) / (13 * 24)) * 1000) / 10)
  const wiPackage = packageOptions.find((item) => item.id === roomOptions.find((r) => r.id === wiRoom)?.packageId)
  const wiTotal = (wiPackage?.price ?? 0) * wiDuration

  async function loadOrders() {
    if (!token) return
    const headers = { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` }
    const [ordersRes, menuRes] = await Promise.all([
      fetch(`${SUPABASE_URL}/rest/v1/food_orders?select=*&order=created_at.desc&limit=100`, { headers }),
      fetch(`${SUPABASE_URL}/rest/v1/menu_items?select=*&order=sort_order.asc`, { headers }),
    ])
    if (ordersRes.ok) setOrders(await ordersRes.json())
    else setError("Gagal memuat pesanan. Pastikan SQL order-makanan-minuman.sql sudah dijalankan dan akunmu berhak admin.")
    if (menuRes.ok) setMenuItems(await menuRes.json())
  }

  async function setOrderStatus(id: string, status: string) {
    if (!token) return
    const res = await fetch(`${SUPABASE_URL}/rest/v1/food_orders?id=eq.${id}`, {
      method: "PATCH",
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ status, updated_at: new Date().toISOString() }),
    })
    if (!res.ok) { setError(`Gagal mengubah status pesanan (${res.status}).`); return }
    loadOrders()
  }

  async function setPaymentStatus(id: string) {
    if (!token) return
    const res = await fetch(`${SUPABASE_URL}/rest/v1/food_orders?id=eq.${id}`, {
      method: "PATCH",
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ payment_status: "lunas", updated_at: new Date().toISOString() }),
    })
    if (!res.ok) { setError(`Gagal mengubah status pembayaran (${res.status}).`); return }
    loadOrders()
  }

  async function toggleMenuItem(item: any) {
    if (!token) return
    const res = await fetch(`${SUPABASE_URL}/rest/v1/menu_items?id=eq.${item.id}`, {
      method: "PATCH",
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ is_available: !item.is_available }),
    })
    if (!res.ok) { setError(`Gagal mengubah menu (${res.status}).`); return }
    loadOrders()
  }

  async function loadWaLogs() {
    if (!token) return
    const res = await fetch(`${SUPABASE_URL}/rest/v1/whatsapp_logs?select=*&order=created_at.desc&limit=50`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` },
    })
    if (res.ok) setWaLogs(await res.json())
    setWaOpen(true)
  }

  async function submitWalkIn(e: React.FormEvent) {
    e.preventDefault()
    if (!token || !wiPackage) return
    const starts = new Date()
    const ends = new Date(starts.getTime() + wiDuration * 3600000)
    const code = `DS-${starts.toISOString().slice(0, 10).replaceAll("-", "")}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
    const res = await fetch(`${SUPABASE_URL}/rest/v1/reservations`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        code,
        room_id: wiRoom,
        package_id: wiPackage.id,
        customer_name: wiName || "Walk-in",
        phone: wiPhone,
        starts_at: starts.toISOString(),
        ends_at: ends.toISOString(),
        duration_hours: wiDuration,
        estimated_total: wiTotal,
        status: "checked_in",
        source: "walk_in",
      }),
    })
    if (!res.ok) {
      setError("Gagal mencatat walk-in. Pastikan nomor WhatsApp format 08… dan bilik tidak bentrok.")
      return
    }
    setWalkInOpen(false)
    setWiName(""); setWiPhone("")
    load(token)
  }

  const visible =
    filter === "aktif"
      ? rows.filter((r) => ["menunggu_verifikasi", "terkonfirmasi", "checked_in"].includes(r.status))
      : rows

  const box: React.CSSProperties = {
    maxWidth: 980,
    margin: "0 auto",
    padding: "32px 20px 64px",
    fontFamily: "inherit",
  }
  const input: React.CSSProperties = {
    width: "100%",
    padding: "12px 14px",
    borderRadius: 10,
    border: "1px solid #3a3348",
    background: "#14111c",
    color: "#fff",
    marginBottom: 12,
  }
  const btn: React.CSSProperties = {
    padding: "8px 14px",
    borderRadius: 999,
    border: "1px solid #3a3348",
    background: "#1d1829",
    color: "#fff",
    cursor: "pointer",
    fontSize: 13,
  }

  if (!token) {
    return (
      <main className="admin-login-page">
        <div className="admin-login-glow" aria-hidden="true" />
        <section className="admin-login-card" aria-labelledby="admin-login-title">
          <img src="/dragon-station-logo.svg" alt="Logo Dragon Station" className="admin-login-logo" />
          <p className="admin-login-eyebrow">Panel Admin</p>
          <h1 id="admin-login-title">Dragon Station</h1>
          <p className="admin-login-sub">
            Masuk untuk mengelola bilik, reservasi, prediksi okupansi, dan rekomendasi promo.
          </p>
          <form onSubmit={login} className="admin-login-form">
            <label>
              <span>Username / Email</span>
              <input
                type="email"
                placeholder="Input Username / Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                required
              />
            </label>
            <label>
              <span>Password</span>
              <div className="admin-password-wrap">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Input Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}>
                  {showPassword ? "Sembunyi" : "Lihat"}
                </button>
              </div>
            </label>
            {error && <p className="admin-login-error" role="alert">{error}</p>}
            <button className="admin-login-button" disabled={loading}>
              {loading ? "Memproses…" : "Masuk ke Dashboard Admin"}
            </button>
          </form>
          <p className="admin-login-note">
            Akun admin dibuat di Supabase Authentication dan diberi hak admin.
          </p>
          <a className="admin-login-back" href="/">← Kembali ke halaman pelanggan</a>
        </section>
      </main>
    )
  }

  const promos = [
    { id: "promo-1", title: `Rekomendasi Promo 1 (Dari Prediksi Jam Sepi)`, desc: `Target kelas & periode waktu sekitar jam ${String(quietHour).padStart(2, "0")}.00 · Usulan besaran promo maks. 25%` },
    { id: "promo-2", title: "Rekomendasi Promo 2", desc: "Target kelas & periode waktu jam sepi berikutnya · Usulan besaran promo maks. 25%" },
  ]

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <img src="/dragon-station-logo.svg" alt="" />
          <div><strong>DRAGON</strong><span>STATION</span></div>
        </div>
        <nav>
          <button className={menu === "operasional" ? "active" : ""} onClick={() => setMenu("operasional")}>1. Operasional &amp; Walk-in</button>
          <button className={menu === "prediksi" ? "active" : ""} onClick={() => setMenu("prediksi")}>2. Prediksi Okupansi</button>
          <button className={menu === "promo" ? "active" : ""} onClick={() => setMenu("promo")}>3. Rekomendasi Promo</button>
          <button className={menu === "order" ? "active" : ""} onClick={() => { setMenu("order"); loadOrders() }}>4. Pesanan Makanan &amp; Minuman</button>
        </nav>
        <button className="admin-logout" onClick={() => { sessionStorage.removeItem("ds-admin-token"); setToken(null) }}>
          Keluar / Logout
        </button>
      </aside>

      <section className="admin-main">
        {error && <p className="admin-login-error" role="alert">{error}</p>}
        {loading && <p className="admin-muted">Memuat…</p>}

        {menu === "operasional" && (
          <>
            <div className="admin-head">
              <h1>1. Manajemen Bilik, Reservasi &amp; Walk-in</h1>
              <div>
                <button style={btn} onClick={loadWaLogs}>Log Pesan WA</button>{" "}
                <button className="admin-primary" onClick={() => setWalkInOpen(true)}>+ Catat Walk-in</button>
              </div>
            </div>
            <div className="admin-room-grid">
              {roomOptions.map((room) => (
                <article key={room.id} className={roomStatus(room.id) === "Kosong" ? "free" : "busy"}>
                  <strong>{room.label}</strong>
                  <span>{roomStatus(room.id)}</span>
                  <small>Status Real-Time</small>
                </article>
              ))}
            </div>
            <div className="admin-head">
              <h2>Pemesanan | Sumber | Bilik &amp; Jadwal | Status | Aksi Admin</h2>
              <div>
                <button style={btn} onClick={() => setFilter("aktif")}>Aktif</button>{" "}
                <button style={btn} onClick={() => setFilter("semua")}>Semua</button>{" "}
                <button style={btn} onClick={() => token && load(token)}>Muat ulang</button>
              </div>
            </div>
            {visible.length === 0 && !loading && <p className="admin-muted">Belum ada reservasi{filter === "aktif" ? " aktif" : ""}.</p>}
            <div className="admin-list">
              {visible.map((r) => (
                <article key={r.id}>
                  <div>
                    <strong>{r.customer_name}</strong>
                    <span>{r.source === "walk_in" ? "Walk-in" : "Online"} · {roomOptions.find((x) => x.id === r.room_id)?.label ?? r.room_id} · {fmt(r.starts_at)}–{fmt(r.ends_at)} WIB</span>
                    <small>{r.code} · {STATUS_LABEL[r.status] || r.status}{r.estimated_total != null && ` · Rp${r.estimated_total.toLocaleString("id-ID")}`} · <a href={`https://wa.me/62${r.phone.replace(/^0/, "")}`} target="_blank" rel="noreferrer">{r.phone}</a></small>
                  </div>
                  <div className="admin-actions">
                    {r.status === "menunggu_verifikasi" && <>
                      <a style={{ ...btn, textDecoration: "none", display: "inline-block" }} href={`https://wa.me/62${r.phone.replace(/^0/, "")}?text=${encodeURIComponent(`Halo ${r.customer_name}, terima kasih sudah reservasi di Dragon Station. Kode reservasi: ${r.code}. Bilik: ${roomOptions.find((x) => x.id === r.room_id)?.label ?? r.room_id}. Jadwal: ${fmt(r.starts_at)}–${fmt(r.ends_at)} WIB.${r.estimated_total != null ? ` Estimasi total Rp${r.estimated_total.toLocaleString("id-ID")}, bayar di lokasi tanpa DP.` : ""} Mohon tiba sebelum jadwal bermain dan tunjukkan kode reservasi saat tiba. Reservasi Anda menjadi Terkonfirmasi setelah chat ini Anda terima.`)}`} target="_blank" rel="noreferrer">Kirim WA Verifikasi</a>
                      <button style={btn} onClick={() => setStatus(r.id, "terkonfirmasi")}>Chat Diterima · Konfirmasi</button>
                      <button style={btn} onClick={() => setStatus(r.id, "gagal_verifikasi")}>Gagal Verifikasi</button>
                    </>}
                    {r.status === "terkonfirmasi" && <>
                      <button style={btn} onClick={() => setStatus(r.id, "checked_in")}>Check-in</button>
                      <button style={btn} onClick={() => setStatus(r.id, "cancelled")}>Batalkan</button>
                    </>}
                    {r.status === "checked_in" && <button style={btn} onClick={() => setStatus(r.id, "completed")}>Bayar &amp; Selesai</button>}
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        {menu === "prediksi" && (
          <>
            <div className="admin-head">
              <h1>2. Dashboard Prediksi Kepadatan &amp; Okupansi</h1>
              <select value={period} onChange={(e) => setPeriod(e.target.value as "hari" | "semua")} className="admin-select">
                <option value="hari">Filter Periode: Hari ini</option>
                <option value="semua">Filter Periode: Semua data</option>
              </select>
            </div>
            <div className="admin-kpi-grid">
              <article><span>KPI 1</span><strong>{occupancy}%</strong><small>Tingkat Okupansi (%)</small></article>
              <article><span>KPI 2</span><strong>{maxHour ? `${String(busyHour).padStart(2, "0")}.00` : "—"}</strong><small>Prediksi Jam Ramai</small></article>
              <article><span>KPI 3</span><strong>{`${String(quietHour).padStart(2, "0")}.00`}</strong><small>Prediksi Jam Sepi</small></article>
            </div>
            <div className="admin-chart">
              <h2>Tren Okupansi &amp; Prediksi Kepadatan per Jam</h2>
              <div className="admin-bars">
                {hourCounts.map((count, hour) => (
                  <div key={hour} title={`${String(hour).padStart(2, "0")}.00 — ${count} reservasi`}>
                    <i style={{ height: `${maxHour ? Math.max(4, (count / maxHour) * 100) : 4}%` }} />
                    <span>{hour % 3 === 0 ? String(hour).padStart(2, "0") : ""}</span>
                  </div>
                ))}
              </div>
              <p className="admin-muted">Perbandingan data historis reservasi per jam. Model Decision Tree (Weka J48) belum terhubung langsung ke dashboard ini.</p>
            </div>
          </>
        )}

        {menu === "promo" && (
          <>
            <div className="admin-head">
              <h1>3. Kelola Rekomendasi Promosi</h1>
              <div className="admin-tabs">
                {(["menunggu", "aktif", "riwayat"] as const).map((tab) => (
                  <button key={tab} className={promoTab === tab ? "active" : ""} onClick={() => setPromoTab(tab)}>
                    {tab === "menunggu" ? "Menunggu" : tab === "aktif" ? "Aktif" : "Riwayat"}
                  </button>
                ))}
              </div>
            </div>
            <div className="admin-list">
              {promos
                .filter((promo) => promoTab === "menunggu" ? !promoDecision[promo.id] : promoTab === "aktif" ? promoDecision[promo.id] === "setuju" : !!promoDecision[promo.id])
                .map((promo) => (
                  <article key={promo.id}>
                    <div><strong>{promo.title}</strong><span>{promo.desc}</span></div>
                    {!promoDecision[promo.id] && (
                      <div className="admin-actions">
                        <button style={btn} onClick={() => setPromoDecision((d) => ({ ...d, [promo.id]: "setuju" }))}>✓ Setujui</button>
                        <button style={btn} onClick={() => setPromoDecision((d) => ({ ...d, [promo.id]: "tolak" }))}>× Tolak</button>
                      </div>
                    )}
                    {promoDecision[promo.id] && <span className="admin-badge">{promoDecision[promo.id] === "setuju" ? "Disetujui" : "Ditolak"}</span>}
                  </article>
                ))}
              {promos.filter((promo) => promoTab === "menunggu" ? !promoDecision[promo.id] : promoTab === "aktif" ? promoDecision[promo.id] === "setuju" : !!promoDecision[promo.id]).length === 0 && (
                <p className="admin-muted">Tidak ada rekomendasi pada tab ini.</p>
              )}
            </div>
            <p className="admin-muted">Promo yang disetujui belum otomatis tampil di halaman pelanggan — keputusan di sini masih tersimpan selama sesi admin ini.</p>
          </>
        )}
        {menu === "order" && (
          <>
            <div className="admin-head">
              <h1>4. Pesanan Makanan &amp; Minuman</h1>
              <button style={btn} onClick={loadOrders}>Muat ulang</button>
            </div>
            {orders.length === 0 && <p className="admin-muted">Belum ada pesanan makanan/minuman.</p>}
            <div className="admin-list">
              {orders.map((o) => (
                <article key={o.id}>
                  <div>
                    <strong>{roomOptions.find((x) => x.id === o.room_id)?.label ?? o.room_id} · {o.customer_name}</strong>
                    <span>{(o.items as any[]).map((i) => `${i.name} × ${i.qty}`).join(", ")}{o.note ? ` · Catatan: ${o.note}` : ""}</span>
                    <small>{o.code} · {fmt(o.created_at)} WIB · Rp{Number(o.total).toLocaleString("id-ID")} · {{ menunggu: "Menunggu", disiapkan: "Disiapkan", diantar: "Diantar", selesai: "Selesai", dibatalkan: "Dibatalkan" }[o.status as string] ?? o.status} · {o.payment_method === "qris" ? "QRIS" : "Cash"} · {{ belum_bayar: "Belum bayar", menunggu_konfirmasi: "Menunggu konfirmasi pembayaran", lunas: "Lunas" }[o.payment_status as string] ?? o.payment_status}</small>
                  </div>
                  <div className="admin-actions">
                    {o.status === "menunggu" && <button style={btn} onClick={() => setOrderStatus(o.id, "disiapkan")}>Terima &amp; Siapkan</button>}
                    {o.status === "disiapkan" && <button style={btn} onClick={() => setOrderStatus(o.id, "diantar")}>Antar ke Bilik</button>}
                    {o.status === "diantar" && <button style={btn} onClick={() => setOrderStatus(o.id, "selesai")}>Selesai</button>}
                    {["menunggu", "disiapkan"].includes(o.status) && <button style={btn} onClick={() => setOrderStatus(o.id, "dibatalkan")}>Batalkan</button>}
                    {o.payment_status !== "lunas" && o.status !== "dibatalkan" && <button style={btn} onClick={() => setPaymentStatus(o.id)}>Pembayaran Diterima</button>}
                  </div>
                </article>
              ))}
            </div>
            <div className="admin-head"><h2>Kelola Menu</h2></div>
            <div className="admin-list">
              {menuItems.map((item) => (
                <article key={item.id}>
                  <div>
                    <strong>{item.name}</strong>
                    <span>{item.category} · Rp{Number(item.price).toLocaleString("id-ID")} · {item.is_available ? "Tersedia" : "Habis"}</span>
                  </div>
                  <div className="admin-actions">
                    <button style={btn} onClick={() => toggleMenuItem(item)}>{item.is_available ? "Tandai Habis" : "Tandai Tersedia"}</button>
                  </div>
                </article>
              ))}
            </div>
            <p className="admin-muted">Pembayaran QRIS diperiksa admin lalu ditandai Pembayaran Diterima; cash dibayar customer saat pesanan diterima.</p>
          </>
        )}
      </section>

      {walkInOpen && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-label="Catat Walk-in">
          <form className="admin-modal" onSubmit={submitWalkIn}>
            <div className="admin-head"><h2>Catat Walk-in</h2><button type="button" style={btn} onClick={() => setWalkInOpen(false)}>×</button></div>
            <label><span>Pilihan Unit &amp; Bilik Tersedia</span>
              <select value={wiRoom} onChange={(e) => setWiRoom(e.target.value)} required>
                {roomOptions.map((room) => <option key={room.id} value={room.id}>{room.label} — {roomStatus(room.id)}</option>)}
              </select>
            </label>
            <label><span>Jam Mulai | Durasi</span>
              <select value={wiDuration} onChange={(e) => setWiDuration(Number(e.target.value))}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => <option key={h} value={h}>Mulai sekarang · {h} jam</option>)}
              </select>
            </label>
            <label><span>Nama Pelanggan</span>
              <input value={wiName} onChange={(e) => setWiName(e.target.value)} placeholder="Input Nama Pelanggan" />
            </label>
            <label><span>Nomor WhatsApp</span>
              <input value={wiPhone} onChange={(e) => setWiPhone(e.target.value)} placeholder="08xx xxxx xxxx" required />
            </label>
            <div className="admin-summary">Ringkasan Total Biaya (Bayar di Lokasi)<strong>Rp{wiTotal.toLocaleString("id-ID")}</strong></div>
            <button className="admin-primary">Simpan &amp; Mulai Sesi Walk-in</button>
            <small className="admin-muted">* Slot bilik otomatis terkunci di jadwal real-time.</small>
          </form>
        </div>
      )}

      {waOpen && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-label="Log Pesan WA">
          <div className="admin-modal">
            <div className="admin-head"><h2>Log Pesan WA</h2><button style={btn} onClick={() => setWaOpen(false)}>×</button></div>
            {waLogs.length === 0 && <p className="admin-muted">Belum ada log pesan WhatsApp.</p>}
            {waLogs.map((log) => (
              <article key={log.id} className="admin-wa-log">
                <strong>{log.phone} · {log.status}</strong>
                <span>{log.message_type} · {fmt(log.created_at)}</span>
                <p>{log.message}</p>
              </article>
            ))}
          </div>
        </div>
      )}
    </main>
  )
}
