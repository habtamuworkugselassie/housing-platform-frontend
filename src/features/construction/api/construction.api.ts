/**
 * Construction API Service
 */
import api from '@/shared/api/client'
import type {
  ConstructionProjectRequest,
  ConstructionProjectResponse,
  ConstructionPhaseRequest,
  ConstructionPhaseResponse,
  MaterialOrderRequest,
  MaterialOrderResponse,
  MaterialInventoryRequest,
  MaterialInventoryResponse,
  MaterialUsageRequest,
  MaterialUsageResponse,
  BillOfQuantitiesRequest,
  BillOfQuantitiesResponse
} from './construction.types'
import type { PaginatedResponse, PageRequest } from '@/shared/types'

export const constructionApi = {

  getProjectById: async (id: string): Promise<ConstructionProjectResponse> => {
    const response = await api.get(`/construction-projects/${id}`)
    return response.data
  },

  createProject: async (project: ConstructionProjectRequest): Promise<ConstructionProjectResponse> => {
    const response = await api.post('/construction-projects', project)
    return response.data
  },

  updateProjectStatus: async (id: string, status: string): Promise<void> => {
    await api.put(`/construction-projects/${id}/status`, null, { params: { status } })
  },



  updatePhaseCompletion: async (projectId: string, phaseId: string, completionPercentage: number): Promise<void> => {
    await api.put(`/construction-projects/${projectId}/phases/${phaseId}/completion`, null, {
      params: { completionPercentage }
    })
  },



  createOrder: async (order: MaterialOrderRequest): Promise<MaterialOrderResponse> => {
    const response = await api.post('/material-orders', order)
    return response.data
  },




  /** Adds [quantityChange] (negative to take away) to the stock; the server takes it as query parameters. */
  adjustInventory: async (id: string, quantityChange: number, reason?: string): Promise<void> => {
    await api.put(`/material-inventory/${id}/adjust`, null, { params: { quantityChange, reason: reason?.trim() || undefined } })
  },



}

/** Bills of quantities, with lines priced from the marketplace catalogue. */
export const boqApi = {
  async list(projectId: string): Promise<BillOfQuantitiesResponse[]> {
    return (await api.get<BillOfQuantitiesResponse[]>('/bills-of-quantities', { params: { projectId } })).data
  },
  async one(id: string): Promise<BillOfQuantitiesResponse> {
    return (await api.get<BillOfQuantitiesResponse>(`/bills-of-quantities/${id}`)).data
  },
  async create(body: BillOfQuantitiesRequest): Promise<BillOfQuantitiesResponse> {
    return (await api.post<BillOfQuantitiesResponse>('/bills-of-quantities', body)).data
  },
  async update(id: string, body: BillOfQuantitiesRequest): Promise<BillOfQuantitiesResponse> {
    return (await api.put<BillOfQuantitiesResponse>(`/bills-of-quantities/${id}`, body)).data
  },
  async remove(id: string): Promise<void> {
    await api.delete(`/bills-of-quantities/${id}`)
  }
}

/** The change in stock for an adjustment: add, take away, or set the count to [quantity]. */
export function quantityChange(type: string, quantity: number, current: number): number {
  const q = Number(quantity) || 0
  if (type === 'SUBTRACT') return -q
  if (type === 'SET') return q - (Number(current) || 0)
  return q
}
