import i18n from '@/i18n'
import { tr } from '@/i18n/autoText'

/**
 * Labels for fixed values the server sends in capitals (a sponsor's tier, a property's status), in
 * the reader's language. Printing the value itself shows English on the Amharic site.
 */
const g = i18n.global

/** "GOLD" -> "Gold" / "ወርቅ". An unknown tier is shown as it is. */
export function sponsorTierLabel(type) {
  const key = `exhibition.sponsorshipPackages.tier.${String(type || '').toUpperCase()}`
  return g.te(key) ? g.t(key) : String(type || '')
}

const STATUS_KEYS = {
  AVAILABLE: 'property.available',
  RESERVED: 'property.reserved',
  SOLD: 'property.sold',
  PLANNED: 'property.planned',
  COMPLETED: 'property.completed'
}

/** "AVAILABLE" -> "Available" / "ይገኛል"; "UNDER_CONSTRUCTION" -> "Under construction". */
export function recordStatusLabel(status) {
  const s = String(status || '').toUpperCase()
  if (STATUS_KEYS[s]) return g.t(STATUS_KEYS[s])
  const words = s.replace(/_/g, ' ').toLowerCase()
  return tr(words.charAt(0).toUpperCase() + words.slice(1))
}
