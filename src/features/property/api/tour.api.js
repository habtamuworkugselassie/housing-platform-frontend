import api from '@/shared/api/client'

/**
 * A property's or a building's 360° tour: panorama scenes the company uploads, and/or a link to a tour hosted on a
 * known 360° website. Every write answers with the whole tour, so the caller just replaces it.
 * Shape: { externalUrl: string|null, scenes: [{ id, title, imageUrl, sortOrder, initialYaw }] }
 */
/** The tour API of a property ('properties') or of a building ('buildings'): the same shape. */
export function tourApiFor(kind = 'properties') {
  const base = (id) => `/${kind}/${id}/tour`
  return {
    async get(id) {
      return (await api.get(base(id))).data
    },
    async addScene(id, file, title) {
      const form = new FormData()
      form.append('file', file)
      form.append('title', title)
      return (await api.post(`${base(id)}/scenes`, form)).data
    },
    async updateScene(id, sceneId, changes) {
      return (await api.patch(`${base(id)}/scenes/${sceneId}`, changes)).data
    },
    async removeScene(id, sceneId) {
      return (await api.delete(`${base(id)}/scenes/${sceneId}`)).data
    },
    async setExternalUrl(id, externalUrl) {
      return (await api.put(base(id), { externalUrl: externalUrl || null })).data
    }
  }
}

export const tourApi = tourApiFor('properties')
export const buildingTourApi = tourApiFor('buildings')

/** Scenes in the order a visitor walks through them. */
export function orderedScenes(tour) {
  return [...(tour?.scenes || [])].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
}
