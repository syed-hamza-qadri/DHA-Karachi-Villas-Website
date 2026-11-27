"use client"

import { useEffect, useState } from "react"
import { Lock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

// Passwordless sign-in: the code is emailed to an allow-listed address and verified on the server.
export function AdminLogin({ onSuccess }: { onSuccess: (role: "owner" | "editor") => void }) {
  const [email, setEmail] = useState("")
  const [code, setCode] = useState("")
  const [step, setStep] = useState<"email" | "code">("email")
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  useEffect(() => { try { const saved = localStorage.getItem("dhakv-admin-email"); if (saved) setEmail(saved) } catch {} }, [])
  const [error, setError] = useState("")

  async function post(url: string, body: unknown) {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    return { ok: res.ok, data: await res.json().catch(() => ({})) }
  }

  async function requestCode(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setError("")
    const { ok, data } = await post("/api/admin/auth/request", { email })
    setBusy(false)
    if (!ok) return setError(data.error || "Could not send a code. Please try again.")
    try { localStorage.setItem("dhakv-admin-email", email.trim().toLowerCase()) } catch {}
    setMessage(data.message || "Check your email for the 6-digit code.")
    setStep("code")
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setError("")
    const { ok, data } = await post("/api/admin/auth/verify", { email, code })
    setBusy(false)
    if (!ok) { setCode(""); return setError(data.error || "The code is incorrect or has expired.") }
    onSuccess(data.role)
  }

  return (
    <div className="dha-admin-auth min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
      <Card className="dha-admin-auth-card w-full max-w-md border-0 bg-white rounded-2xl shadow-xl">
        <CardContent className="p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-primary to-red-500 rounded-2xl flex items-center justify-center mx-auto mb-4"><Lock className="h-8 w-8 text-white" /></div>
            <h1 className="text-2xl font-bold text-slate-900 mb-2">Admin sign in</h1>
            <p className="text-slate-600">{step === "email" ? "Enter your staff email. We will send you a 6-digit code." : message}</p>
          </div>

          {step === "email" ? (
            <form onSubmit={requestCode} className="space-y-6">
              <div>
                <Label htmlFor="admin-email" className="text-sm font-medium text-slate-700">Email</Label>
                <Input id="admin-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="mt-1 rounded-xl" required />
              </div>
              {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
              <Button type="submit" disabled={busy} className="w-full bg-gradient-to-r from-primary to-red-500 text-white rounded-xl py-3 font-semibold">{busy ? "Sending code..." : "Send code"}</Button>
            </form>
          ) : (
            <form onSubmit={verify} className="space-y-6">
              <div>
                <Label htmlFor="admin-code" className="text-sm font-medium text-slate-700">6-digit code</Label>
                <Input id="admin-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="123456" className="mt-1 rounded-xl text-center text-xl tracking-widest" required />
              </div>
              {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
              <Button type="submit" disabled={busy || code.length !== 6} className="w-full bg-gradient-to-r from-primary to-red-500 text-white rounded-xl py-3 font-semibold">{busy ? "Checking..." : "Sign in"}</Button>
              <button type="button" onClick={() => { setStep("email"); setCode(""); setError("") }} className="w-full text-sm text-slate-600 underline">Use a different email</button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
