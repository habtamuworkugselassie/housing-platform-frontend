import api from '@/shared/api/client'

/**
 * A property's 360° tour: panorama scenes the company uploads, and/or a link to a tour hosted on a
 * known 360° website. Every write answers with the whole tour, so the caller just replaces it.
 * Shape: { externalUrl: string|null, scenes: [{ id, title, imageUrl, sortOrder, initialYaw }] }
 */
export const tourApi = {
  async get(propertyId) {
    return (await api.get(`/properties/${propertyId}/tour`)).data
  },
  async addScene(propertyId, file, title) {
    const form = new FormData()
    form.append('file', file)
    form.append('title', title)
    return (await api.post(`/properties/${propertyId}/tour/scenes`, form)).data
  },
  async updateScene(propertyId, sceneId, changes) {
    return (await api.patch(`/properties/${propertyId}/tour/scenes/${sceneId}`, changes)).data
  },
  async removeScene(propertyId, sceneId) {
    return (await api.delete(`/properties/${propertyId}/tour/scenes/${sceneId}`)).data
  },
  async setExternalUrl(propertyId, externalUrl) {
    return (await api.put(`/properties/${propertyId}/tour`, { externalUrl: externalUrl || null })).data
  }
}

/** Scenes in the order a visitor walks through them. */
export function orderedScenes(tour) {
  return [...(tour?.scenes || [])].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
}
