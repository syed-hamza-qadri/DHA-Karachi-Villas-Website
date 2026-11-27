import { redirect } from "next/navigation"

// Old bookmark: adding a property now lives at /admin/properties/new
export default function OldAddPropertyRoute() {
  redirect("/admin/properties/new")
}
