import { describe, it, expect } from 'vitest'
import { PROPERTY_TYPES, hasRooms, dropRoomFields } from './propertyTypes'

describe('property types', () => {
  it('lists the shop, which like land has no rooms', () => {
    expect(PROPERTY_TYPES).toContain('SHOP')
    expect(hasRooms('SHOP')).toBe(false)
    expect(hasRooms('LAND')).toBe(false)
    expect(hasRooms('APARTMENT')).toBe(true)
    expect(hasRooms(undefined)).toBe(true)
  })

  it('clears bedrooms, bathrooms and furnishing of a shop form only', () => {
    const shop = { type: 'SHOP', bedrooms: 2, bathrooms: 1, isFullyFurnished: true }
    dropRoomFields(shop)
    expect(shop).toEqual({ type: 'SHOP', bedrooms: null, bathrooms: null, isFullyFurnished: false })
    const flat = { type: 'APARTMENT', bedrooms: 2, bathrooms: 1, isFullyFurnished: true }
    dropRoomFields(flat)
    expect(flat.bedrooms).toBe(2)
  })
})
