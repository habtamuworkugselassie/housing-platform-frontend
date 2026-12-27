/**
 * Property types, as the backend's Property.PropertyType. A shop (commercial unit) and land have no
 * bedrooms or bathrooms and are not "furnished": forms hide those fields and pages show the floor
 * and size instead.
 */
export const PROPERTY_TYPES = ['APARTMENT', 'HOUSE', 'VILLA', 'CONDOMINIUM', 'TOWNHOUSE', 'LAND', 'SHOP']

/**
 * A property type's English label as a fixed literal, so the build lists it for translation. Wrap
 * the result in `$trv` (template) or `trv` (script) to show it in the reader's language.
 */
export function propertyTypeLabel(type) {
  switch (String(type || '').toUpperCase()) {
    case 'APARTMENT':
      return 'Apartment'
    case 'HOUSE':
      return 'House'
    case 'VILLA':
      return 'Villa'
    case 'CONDOMINIUM':
      return 'Condominium'
    case 'TOWNHOUSE':
      return 'Townhouse'
    case 'LAND':
      return 'Land'
    case 'SHOP':
      return 'Shop'
    default:
      return type || ''
  }
}

const WITHOUT_ROOMS = new Set(['SHOP', 'LAND'])

/** Whether a property of this type has bedrooms, bathrooms and furnishing. Unknown types do. */
export function hasRooms(type) {
  return !WITHOUT_ROOMS.has(String(type || '').toUpperCase())
}

/** Clears the room fields of a form when its type has none (the server ignores them for a shop). */
export function dropRoomFields(form) {
  if (!form || hasRooms(form.type)) return
  form.bedrooms = null
  form.bathrooms = null
  if ('isFullyFurnished' in form) form.isFullyFurnished = false
}
