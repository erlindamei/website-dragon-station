'use server'

import { getPackage, getRoom } from '@/lib/booking-config'

export type PublicBooking = {
  id: string
  packageId: string
  room: string
  startAt: string
  endAt: string
  status: 'menunggu_verifikasi' | 'terkonfirmasi' | 'checked_in'
}

export type CreateBookingInput = {
  customerName: string
  phone: string
  packageId: string
  room: string
  date: string
  time: string
  duration: number
  service?: string
}

export type BookingActionResult =
  | { success: true; bookingId: string; code: string; estimatedTotal: number | null; status: string }
  | { success: false; field?: string; message: string }

const datePattern = /^\d{4}-\d{2}-\d{2}$/
const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/

const CONFIG_MESSAGE =
  'Reservasi online belum aktif karena konfigurasi database belum lengkap. Silakan coba lagi nanti atau datang langsung ke lokasi.'

function supabaseConfig(): { url: string; key: string } | null {
  const url = (
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dvveqkoongxgwytryabn.supabase.co'
  ).replace(/\/$/, '')
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!key) return null
  return { url, key }
}

type RpcResult<T> = { ok: true; data: T } | { ok: false; message: string }

async function callRpc<T>(name: string, body: Record<string, unknown>): Promise<RpcResult<T>> {
  const config = supabaseConfig()
  if (!config) return { ok: false, message: CONFIG_MESSAGE }

  let response: Response
  try {
    response = await fetch(`${config.url}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: {
        apikey: config.key,
        Authorization: `Bearer ${config.key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    })
  } catch {
    return {
      ok: false,
      message: 'Tidak dapat terhubung ke database reservasi. Periksa koneksi lalu coba lagi.',
    }
  }

  const responseBody: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const message =
      responseBody && typeof responseBody === 'object' && 'message' in responseBody
        ? String((responseBody as { message: unknown }).message)
        : ''
    return {
      ok: false,
      message: message || 'Reservasi belum dapat diproses. Silakan coba lagi.',
    }
  }

  return { ok: true, data: responseBody as T }
}

type AvailabilityRow = {
  room_id: string
  package_id: string
  starts_at: string
  ends_at: string
  status: string
}

export async function getAvailability(date: string): Promise<PublicBooking[]> {
  if (!datePattern.test(date)) return []

  const result = await callRpc<AvailabilityRow[]>('get_availability', { p_date: date })
  if (!result.ok || !Array.isArray(result.data)) return []

  return result.data.map((row) => ({
    id: `${row.room_id}-${row.starts_at}`,
    packageId: row.package_id,
    room: row.room_id,
    startAt: row.starts_at,
    endAt: row.ends_at,
    status: row.status === 'checked_in' ? 'checked_in' : row.status === 'menunggu_verifikasi' ? 'menunggu_verifikasi' : 'terkonfirmasi',
  }))
}

type CreateReservationRow = {
  id: string
  code: string
  estimated_total: number | null
  status: string
}

export async function createBooking(input: CreateBookingInput): Promise<BookingActionResult> {
  const customerName = typeof input.customerName === 'string' ? input.customerName.trim() : ''
  const phone = typeof input.phone === 'string' ? input.phone.replace(/[^\d+]/g, '') : ''
  const packageId = typeof input.packageId === 'string' ? input.packageId : ''
  const roomId = typeof input.room === 'string' ? input.room : ''
  const selectedPackage = getPackage(packageId)
  const room = getRoom(roomId)
  const durationHours = Number(input.duration)

  if (customerName.length < 2 || customerName.length > 80) {
    return { success: false, field: 'name', message: 'Masukkan nama lengkap yang valid.' }
  }
  if (!/^(?:\+62|62|0)8\d{7,12}$/.test(phone)) {
    return { success: false, field: 'phone', message: 'Masukkan nomor WhatsApp Indonesia yang valid.' }
  }
  const deluxeCrossPackage =
    selectedPackage?.tier === 'Deluxe' && room?.tier === 'Deluxe'
  if (!selectedPackage || !room || (room.packageId !== packageId && !deluxeCrossPackage)) {
    return { success: false, field: 'room', message: 'Pilih bilik yang sesuai dengan paket.' }
  }
  if (
    selectedPackage.tier === 'Deluxe' &&
    typeof input.service === 'string' &&
    input.service.includes('Karaoke') &&
    room.id !== 'deluxe-ps3-1'
  ) {
    return {
      success: false,
      field: 'room',
      message: 'Karaoke hanya tersedia di Ruang Deluxe 1. Pilih ruang tersebut ya.',
    }
  }
  if (!datePattern.test(input.date) || !timePattern.test(input.time)) {
    return { success: false, field: 'schedule', message: 'Tanggal atau jam mulai tidak valid.' }
  }
  if (!Number.isInteger(durationHours) || durationHours < 1 || durationHours > 12) {
    return { success: false, field: 'duration', message: 'Durasi harus antara 1 sampai 12 jam.' }
  }

  const start = new Date(`${input.date}T${input.time}:00+07:00`)
  if (Number.isNaN(start.getTime())) {
    return { success: false, field: 'schedule', message: 'Tanggal atau jam mulai tidak valid.' }
  }

  const rpcBody = {
    p_customer_name: customerName,
    p_phone: phone,
    p_package_id: selectedPackage.id,
    p_room_id: room.id,
    p_start_at: start.toISOString(),
    p_duration_hours: durationHours,
    p_booking_mode: 'fixed',
  }
  let result = await callRpc<CreateReservationRow[]>('create_reservation', {
    ...rpcBody,
    p_service: typeof input.service === 'string' ? input.service : 'PlayStation',
  })
  if (!result.ok && /p_service|function.*create_reservation/i.test(result.message)) {
    result = await callRpc<CreateReservationRow[]>('create_reservation', rpcBody)
  }

  if (!result.ok) {
    return { success: false, message: result.message }
  }

  const row = Array.isArray(result.data) ? result.data[0] : undefined
  if (!row) {
    return {
      success: false,
      message: 'Reservasi belum dapat disimpan. Silakan periksa jadwal lalu coba lagi.',
    }
  }

  return {
    success: true,
    bookingId: String(row.id),
    code: String(row.code),
    estimatedTotal: row.estimated_total,
    status: row.status,
  }
}
