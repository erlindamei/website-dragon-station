export const packageOptions = [
  { id: 'regular-ps3', tier: 'Reguler', console: 'PlayStation 3', price: 6000 },
  { id: 'regular-ps4', tier: 'Reguler', console: 'PlayStation 4', price: 8000 },
  { id: 'extra-ps3', tier: 'Extra', console: 'PlayStation 3', price: 8000 },
  { id: 'extra-ps4', tier: 'Extra', console: 'PlayStation 4', price: 10000 },
  { id: 'deluxe-ps3', tier: 'Deluxe', console: 'PlayStation 3', price: 12000 },
  { id: 'deluxe-ps4', tier: 'Deluxe', console: 'PlayStation 4', price: 14000 },
  { id: 'suite-ps5', tier: 'Suite', console: 'PlayStation 5', price: 20000 },
] as const

export type PackageId = (typeof packageOptions)[number]['id']
export type TierName = (typeof packageOptions)[number]['tier']

export const roomOptions = [
  { id: 'regular-ps3-1', label: 'Reguler PS3 · 1', packageId: 'regular-ps3', tier: 'Reguler' },
  { id: 'regular-ps3-2', label: 'Reguler PS3 · 2', packageId: 'regular-ps3', tier: 'Reguler' },
  { id: 'regular-ps3-3', label: 'Reguler PS3 · 3', packageId: 'regular-ps3', tier: 'Reguler' },
  { id: 'regular-ps4-1', label: 'Reguler PS4 · 1', packageId: 'regular-ps4', tier: 'Reguler' },
  { id: 'regular-ps4-2', label: 'Reguler PS4 · 2', packageId: 'regular-ps4', tier: 'Reguler' },
  { id: 'regular-ps4-3', label: 'Reguler PS4 · 3', packageId: 'regular-ps4', tier: 'Reguler' },
  { id: 'extra-ps3-1', label: 'Extra PS3 · 1', packageId: 'extra-ps3', tier: 'Extra' },
  { id: 'extra-ps4-1', label: 'Extra PS4 · 1', packageId: 'extra-ps4', tier: 'Extra' },
  { id: 'deluxe-ps3-1', label: 'Deluxe PS3 · 1', packageId: 'deluxe-ps3', tier: 'Deluxe' },
  { id: 'deluxe-ps3-2', label: 'Deluxe PS3 · 2', packageId: 'deluxe-ps3', tier: 'Deluxe' },
  { id: 'deluxe-ps4-1', label: 'Deluxe PS4 · 1', packageId: 'deluxe-ps4', tier: 'Deluxe' },
  { id: 'deluxe-ps4-2', label: 'Deluxe PS4 · 2', packageId: 'deluxe-ps4', tier: 'Deluxe' },
  { id: 'suite-ps5-1', label: 'Suite PS5 · 1', packageId: 'suite-ps5', tier: 'Suite' },
] as const satisfies ReadonlyArray<{
  id: string
  label: string
  packageId: PackageId
  tier: TierName
}>

export type RoomId = (typeof roomOptions)[number]['id']

export const roomsForPackage = (packageId: string) =>
  roomOptions.filter((room) => room.packageId === packageId)

export const getPackage = (packageId: string) =>
  packageOptions.find((item) => item.id === packageId)

export const getRoom = (roomId: string) => roomOptions.find((room) => room.id === roomId)
