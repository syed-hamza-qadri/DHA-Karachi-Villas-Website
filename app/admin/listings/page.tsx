import { redirect } from "next/navigation"

// Old bookmark: the listings screen now lives at /admin/properties
export default function OldListingsRoute() {
  redirect("/admin/properties")
}
