import type { Metadata } from "next"

// Admin pages are never indexed and never cached.
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false, nocache: true } }

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children
}
