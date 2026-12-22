import React from "react"
import type { Metadata } from "next"
import "./styles.css"

const title = "Dragon Station — Rental PlayStation 24 Jam"
const description =
  "Rental PlayStation 24 jam dengan 13 konsol, ruang nyaman, dan reservasi online real-time."

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  ),
  title,
  description,
  robots: { index: false, follow: false },
  icons: { icon: "/favicon.svg" },
  openGraph: { title, description },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-[#09080c] text-white antialiased">
        <div id="root">{children}</div>
      </body>
    </html>
  )
}
