import type { Metadata } from "next"
import { AdminShell } from "@/components/admin/shell"

// Admin pages are never indexed and never cached. The shell provides sign-in, the sidebar and the session.
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false, nocache: true } }

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>
}
