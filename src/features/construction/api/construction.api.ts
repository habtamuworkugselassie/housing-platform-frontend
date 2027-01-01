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

export interface TeamMember { id: string; userId: string; name: string; email: string; role: string; assignedDate: string; notes?: string | null }
export interface TeamCandidate { userId: string; name: string; email: string }
export interface ProjectTask {
  id: string
  phaseId: string
  phaseName: string
  name: string
  description?: string | null
  status: string
  priority: string
  assignedTo?: string | null
  assigneeName?: string | null
  startDate?: string | null
  dueDate?: string | null
  completedDate?: string | null
  estimatedHours?: number | null
  actualHours?: number | null
  completionPercentage?: number | null
  notes?: string | null
  /** Decided by the server: past its due date and not completed or cancelled. */
  overdue: boolean
}
/** The values the forms offer, from the server's enums. */
export interface TaskChoices { statuses: string[]; priorities: string[]; teamRoles: string[] }

/** A project's team (people of its own company) and the tasks of its phases. */
export const projectWorkApi = {
  team: async (projectId: string) => (await api.get<TeamMember[]>(`/construction-projects/${projectId}/team`)).data,
  candidates: async (projectId: string) => (await api.get<TeamCandidate[]>(`/construction-projects/${projectId}/team/candidates`)).data,
  addMember: async (projectId: string, body: { userId: string; role?: string; notes?: string | null }) =>
    (await api.post<TeamMember>(`/construction-projects/${projectId}/team`, body)).data,
  changeMember: async (projectId: string, member: TeamMember, body: { role?: string; notes?: string | null }) =>
    (await api.put<TeamMember>(`/construction-projects/${projectId}/team/${member.id}`, { userId: member.userId, ...body })).data,
  removeMember: async (projectId: string, memberId: string) => {
    await api.delete(`/construction-projects/${projectId}/team/${memberId}`)
  },
  tasks: async (projectId: string) => (await api.get<ProjectTask[]>(`/construction-projects/${projectId}/tasks`)).data,
  choices: async (projectId: string) => (await api.get<TaskChoices>(`/construction-projects/${projectId}/tasks/choices`)).data,
  createTask: async (projectId: string, body: Record<string, unknown>) => (await api.post<ProjectTask>(`/construction-projects/${projectId}/tasks`, body)).data,
  updateTask: async (projectId: string, taskId: string, body: Record<string, unknown>) =>
    (await api.put<ProjectTask>(`/construction-projects/${projectId}/tasks/${taskId}`, body)).data,
  setTaskStatus: async (projectId: string, taskId: string, status: string) =>
    (await api.put<ProjectTask>(`/construction-projects/${projectId}/tasks/${taskId}/status`, null, { params: { status } })).data,
  deleteTask: async (projectId: string, taskId: string) => {
    await api.delete(`/construction-projects/${projectId}/tasks/${taskId}`)
  }
}
