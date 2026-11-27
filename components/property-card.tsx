import Link from "next/link"
import { Bath, BedDouble, MapPin, Maximize2 } from "lucide-react"
import { MediaImage } from "@/components/media-image"
import { PLACEHOLDER_IMAGE } from "@/lib/media"
import { availabilityLabels, formatPrice, type Property } from "@/lib/property-types"

export function PropertyCard({ property, index = 0, priority = false }: { property: Property; index?: number; priority?: boolean }) {
  const image = property.images?.[0] || property.image || PLACEHOLDER_IMAGE
  return (
    <Link href={`/properties/${encodeURIComponent(property.id)}`} className="catalog-property-card" style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}>
      <div className="catalog-property-image">
        <MediaImage src={image} alt={`${property.title} in ${property.location}`} priority={priority} />
        <span className="catalog-badge">{property.availability === "under_offer" ? availabilityLabels.under_offer : property.status}</span>
      </div>
      <div className="catalog-card-body">
        <div className="catalog-price">PKR {formatPrice(property.price)}</div>
        <h2>{property.title}</h2>
        <p className="catalog-location"><MapPin size={15} />{property.location}</p>
        <div className="catalog-stats">
          {property.bedrooms ? <span><BedDouble size={14} />{property.bedrooms} bed</span> : null}
          {property.bathrooms ? <span><Bath size={14} />{property.bathrooms} bath</span> : null}
          {property.area || property.buildingSize ? <span><Maximize2 size={14} />{property.area || property.buildingSize}</span> : null}
        </div>
      </div>
    </Link>
  )
}
