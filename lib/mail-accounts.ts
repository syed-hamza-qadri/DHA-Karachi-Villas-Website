// Sender accounts for the admin mailbox (client-safe; no secrets). The domain is verified in Resend.
export const MAIL_DOMAIN = "dhakv.com"

export interface MailAccount {
  id: "info" | "farhan"
  address: string
  name: string
  label: string
  /** Shown on the public website? Only the company address is. */
  public: boolean
  signature: string
}

const office = "DHA Karachi Villas\nBukhari Commercial Lane 15, DHA Phase 6, Karachi\n+92 311 1468 222 | www.dhakv.com"

export const mailAccounts: MailAccount[] = [
  { id: "info", address: `info@${MAIL_DOMAIN}`, name: "DHA Karachi Villas", label: `info@${MAIL_DOMAIN} (company)`, public: true, signature: `Kind regards,\n${office}` },
  { id: "farhan", address: `farhan@${MAIL_DOMAIN}`, name: "Farhan", label: `farhan@${MAIL_DOMAIN} (personal)`, public: false, signature: `Kind regards,\nFarhan\n${office}` },
]

export const getMailAccount = (id: string) => mailAccounts.find((a) => a.id === id)
export const formatFrom = (a: MailAccount) => `${a.name} <${a.address}>`
