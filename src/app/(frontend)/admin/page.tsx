"use client"

import { useCallback, useEffect, useState } from "react"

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
  const [menu, setMenu] = useState<"operasional" | "prediksi" | "promo">("operasional")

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
        if (!res.ok) throw new Error(`Gagal memuat data (${res.status}).`)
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

  const visible =
    filter === "aktif"
      ? rows.filter((r) => ["terkonfirmasi", "checked_in"].includes(r.status))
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

  return (
    <main style={box}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <h1 style={{ fontSize: 28 }}>Reservasi Dragon Station</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <button style={btn} onClick={() => setFilter("aktif")}>Aktif</button>
          <button style={btn} onClick={() => setFilter("semua")}>Semua</button>
          <button style={btn} onClick={() => token && load(token)}>Muat ulang</button>
          <button
            style={btn}
            onClick={() => {
              sessionStorage.removeItem("ds-admin-token")
              setToken(null)
            }}
          >
            Keluar
          </button>
        </div>
      </div>
      {error && <p style={{ color: "#ff8fa3" }}>{error}</p>}
      {loading && <p style={{ color: "#b9b3c9" }}>Memuat…</p>}
      {!loading && visible.length === 0 && (
        <p style={{ color: "#b9b3c9", marginTop: 24 }}>
          Belum ada reservasi{filter === "aktif" ? " aktif" : ""}. Kalau kamu yakin sudah ada,
          pastikan akun login ini sudah diberi hak admin (app_metadata role = admin).
        </p>
      )}
      <div style={{ display: "grid", gap: 12, marginTop: 20 }}>
        {visible.map((r) => (
          <article
            key={r.id}
            style={{ border: "1px solid #2c2638", borderRadius: 14, padding: 16, background: "#100d17" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
              <strong>
                {r.customer_name} · {r.room_id}
              </strong>
              <span style={{ color: "#2ee6c8" }}>{STATUS_LABEL[r.status] || r.status}</span>
            </div>
            <p style={{ color: "#b9b3c9", margin: "6px 0" }}>
              {r.code} · {fmt(r.starts_at)} – {fmt(r.ends_at)} WIB · {r.duration_hours} jam
              {r.estimated_total != null && ` · Rp${r.estimated_total.toLocaleString("id-ID")}`}
              {" · "}
              <a
                href={`https://wa.me/62${r.phone.replace(/^0/, "")}`}
                target="_blank"
                rel="noreferrer"
                style={{ color: "#2ee6c8" }}
              >
                {r.phone}
              </a>
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {r.status === "terkonfirmasi" && (
                <>
                  <button style={btn} onClick={() => setStatus(r.id, "checked_in")}>Pelanggan datang</button>
                  <button style={btn} onClick={() => setStatus(r.id, "cancelled")}>Batalkan</button>
                </>
              )}
              {r.status === "checked_in" && (
                <button style={btn} onClick={() => setStatus(r.id, "completed")}>Selesai main</button>
              )}
            </div>
          </article>
        ))}
      </div>
    </main>
  )
}
