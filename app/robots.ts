import type { MetadataRoute } from "next"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin/", "/add-property/", "/api/"] },
    sitemap: "https://www.dhakv.com/sitemap.xml",
  }
}
