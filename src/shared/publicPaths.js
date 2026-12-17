/**
 * The public addresses of records, in one place (the backend's PublicPaths says the same).
 *
 * - A company is under the directory, by the category its type is listed in and its name:
 *   /directory/developers/merit-properties-plc
 * - Properties and buildings are on the marketplace: /marketplace/properties/:id,
 *   /marketplace/buildings/:id, and the list is /marketplace/properties.
 *
 * The old addresses (/organizations/:id, /properties/:id, /buildings/:id, /real-estate,
 * /properties, /marketplace/real-estate) redirect permanently to these.
 */
import { DIRECTORY_CATEGORIES } from '@/features/directory/directoryCategories'

/** The route pattern of a category, for the router. */
export const CATEGORY_PATTERN = DIRECTORY_CATEGORIES.map((c) => c.slug).join('|')

/** The directory category a company of this type is listed under (a developer is with real estate). */
export function categoryOf(type) {
  const t = String(type || '').toUpperCase()
  return DIRECTORY_CATEGORIES.find((c) => c.type === t)?.slug || 'developers'
}

/**
 * A company's page. Takes the company ({ id, slug, type }), or just its id when that is all a
 * screen has: the old address then redirects to the right one.
 */
export function companyPath(org) {
  if (!org) return '/directory'
  if (typeof org !== 'object') return `/organizations/${org}`
  if (org.slug) return `/directory/${categoryOf(org.type)}/${org.slug}`
  return `/organizations/${org.id}`
}

export const PROPERTIES_PATH = '/marketplace/properties'

export const propertyPath = (id) => `${PROPERTIES_PATH}/${id}`
export const buildingPath = (id) => `/marketplace/buildings/${id}`

/** A property or a building, as the lists mix them ({ id, type: 'property' | 'building' }). */
export const listingItemPath = (item) => (item?.type === 'building' ? buildingPath(item.id) : propertyPath(item.id))

/** Every property and building one developer has on the marketplace. */
export const developerPropertiesPath = (org) => (org?.slug ? `${PROPERTIES_PATH}?developer=${encodeURIComponent(org.slug)}` : PROPERTIES_PATH)
