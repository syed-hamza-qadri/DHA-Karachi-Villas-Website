"use client"

import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
import { Footer } from "@/components/footer"
import { Header } from "@/components/header"

// Public pages get the website header and footer; the admin area has its own shell and none of the public chrome.
export function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname() || ""
  if (pathname.startsWith("/admin")) return <>{children}</>
  return (
    <>
      <Header />
      <main>{children}</main>
      <Footer />
    </>
  )
}
