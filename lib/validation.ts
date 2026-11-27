import { z } from "zod"
import { getArea } from "@/lib/locations"

const imageRef = z.string().trim().min(1).max(600).refine((v) => v.startsWith("r2:uploads/") || v.startsWith("r2:variants/") || /^https:\/\//.test(v), "Invalid image reference")

const optionalText = (max: number) => z.string().trim().max(max).nullable().optional().transform((v) => (v ? v : null))
const optionalNumber = (max: number, int = false) =>
  z.union([z.number(), z.string(), z.null()]).optional().transform((v) => (v === null || v === undefined || v === "" ? null : Number(v)))
    .refine((v) => v === null || (Number.isFinite(v) && v >= 0 && v <= max && (!int || Number.isInteger(v))), "Invalid number")

export const propertySchema = z.object({
  id: z.string().trim().max(40).regex(/^[A-Za-z0-9._-]*$/, "ID may use letters, numbers, dot, dash and underscore").optional(),
  title: z.string().trim().min(3).max(255),
  price: z.coerce.number().positive().max(100_000_000_000),
  location: z.string().trim().min(2).max(255),
  type: z.string().trim().min(2).max(100),
  status: z.enum(["For Sale", "For Rent"]),
  category: z.enum(["residential", "commercial"]),
  description: z.string().trim().min(10).max(10000),
  bedrooms: optionalNumber(50, true),
  bathrooms: optionalNumber(50),
  area: optionalText(50),
  buildingSize: optionalText(50),
  features: z.array(z.string().trim().min(1).max(80)).max(60).default([]),
  images: z.array(imageRef).max(40).default([]),
  availability: z.enum(["active", "under_offer", "sold", "rented", "hidden"]).default("active"),
  areaSlug: z.string().nullable().optional().refine((v) => !v || Boolean(getArea(v)), "Unknown area").transform((v) => v || null),
})
export type PropertyInput = z.infer<typeof propertySchema>

export const enquirySchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().min(7).max(30).regex(/^[0-9+()\-\s]+$/, "Enter a valid phone number"),
  purpose: z.string().trim().max(60).optional().default(""),
  propertyType: z.string().trim().max(60).optional().default(""),
  customPropertyType: z.string().trim().max(60).optional().default(""),
  message: z.string().trim().min(5).max(4000),
  propertyId: z.string().trim().max(40).nullable().optional(),
  website: z.string().max(500).optional().default(""), // honeypot: real visitors leave it empty (handled silently in the action)
})
