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
  BillOfQuantitiesResponse,
  BoqApprovalPreview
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
  },
  /** Someone other than who prepared it; the server says who may (`canApprove`). */
  async approve(id: string, version?: number | null): Promise<BillOfQuantitiesResponse> {
    return (await api.post<BillOfQuantitiesResponse>(`/bills-of-quantities/${id}/approve`, null, { params: version == null ? {} : { version } })).data
  },
  /** What approving does to each phase's budget, and the amount in no phase. */
  async approvalPreview(id: string): Promise<BoqApprovalPreview> {
    return (await api.get<BoqApprovalPreview>(`/bills-of-quantities/${id}/approval-preview`)).data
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
  parentTaskId?: string | null
  parentTaskName?: string | null
  projectId?: string
  projectName?: string | null
  /** Decided by the server: past its due date and not completed or cancelled. */
  overdue: boolean
  /** The server's answer: not completed or cancelled. */
  open: boolean
  /** The server's answer: not started yet, so "Start work" is offered. */
  canStart: boolean
}
/** The values the forms offer, from the server's enums. */
export interface WorkChoices {
  taskStatuses: string[]
  priorities: string[]
  teamRoles: string[]
  milestoneStatuses: string[]
  issueTypes: string[]
  issueSeverities: string[]
  issueStatuses: string[]
  documentTypes: string[]
  weatherConditions: string[]
  changeOrderStatuses: string[]
  changeOrderReasons: string[]
  boqItemKinds: string[]
  boqCostKinds: string[]
  /** The document types a bill of quantities can be measured from. */
  designDocumentTypes: string[]
  issuePriorities: string[]
  /** The value each list starts at in a new record (taskStatus, priority, teamRole, taskStartedStatus, ...). */
  defaults: Record<string, string>
}
export interface DailyLog {
  id: string
  logDate: string
  weather?: string | null
  workersOnSite?: number | null
  workDone: string
  delays?: string | null
  incidents?: string | null
  visitors?: string | null
  notes?: string | null
  authorName?: string | null
  /** The server's answer: the reader wrote it (or is an admin). Nobody deletes an entry. */
  canEdit: boolean
}
export interface ChangeOrder {
  id: string
  phaseId?: string | null
  phaseName?: string | null
  number: number
  title: string
  description: string
  reason?: string | null
  costImpact: number
  timeImpactDays: number
  status: string
  requesterName?: string | null
  deciderName?: string | null
  decidedAt?: string | null
  decisionNote?: string | null
  createdAt?: string
  /** The server's answer: it is proposed and the reader did not ask for it. */
  canDecide: boolean
  /** The server's answer: it is proposed and the reader asked for it (or is an admin). */
  canEdit: boolean
}
export interface PhaseBudget {
  phaseId: string
  name: string
  budget?: number | null
  approvedChanges: number
  revisedBudget?: number | null
  actualCost: number
  variance?: number | null
  overBudget: boolean
}
/** Planned against spent, revised by the approved change orders; all worked out by the server. */
export interface BudgetSummary {
  currency?: string | null
  originalBudget?: number | null
  approvedChanges: number
  pendingChanges: number
  revisedBudget?: number | null
  spent: number
  committed: number
  remaining?: number | null
  overBudget: boolean
  plannedEndDate?: string | null
  approvedDays: number
  revisedEndDate?: string | null
  phases: PhaseBudget[]
}
export interface Milestone {
  id: string
  phaseId?: string | null
  phaseName?: string | null
  name: string
  description?: string | null
  targetDate: string
  actualDate?: string | null
  status: string
  critical: boolean
  completionPercentage?: number | null
  notes?: string | null
  overdue: boolean
}
export interface ProjectIssue {
  id: string
  phaseId?: string | null
  phaseName?: string | null
  title: string
  description: string
  type: string
  severity: string
  status: string
  priority: string
  reportedBy?: string | null
  reporterName?: string | null
  assignedTo?: string | null
  assigneeName?: string | null
  dueDate?: string | null
  resolvedDate?: string | null
  resolution?: string | null
  impact?: string | null
  mitigationPlan?: string | null
  overdue: boolean
  /** The server's answer: not resolved, closed or cancelled. */
  open: boolean
  createdAt?: string
}
export interface ProjectDocument {
  id: string
  phaseId?: string | null
  phaseName?: string | null
  name: string
  description?: string | null
  documentType: string
  fileName: string
  contentType?: string | null
  fileSize?: number | null
  versionNumber: number
  latest: boolean
  uploaderName?: string | null
  uploadedAt?: string
}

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
  choices: async (projectId: string) => (await api.get<WorkChoices>(`/construction-projects/${projectId}/choices`)).data,
  /** The signed-in person's own tasks in every project. */
  myTasks: async () => (await api.get<ProjectTask[]>('/construction-tasks/mine')).data,
  createTask: async (projectId: string, body: Record<string, unknown>) => (await api.post<ProjectTask>(`/construction-projects/${projectId}/tasks`, body)).data,
  updateTask: async (projectId: string, taskId: string, body: Record<string, unknown>) =>
    (await api.put<ProjectTask>(`/construction-projects/${projectId}/tasks/${taskId}`, body)).data,
  setTaskStatus: async (projectId: string, taskId: string, status: string) =>
    (await api.put<ProjectTask>(`/construction-projects/${projectId}/tasks/${taskId}/status`, null, { params: { status } })).data,
  deleteTask: async (projectId: string, taskId: string) => {
    await api.delete(`/construction-projects/${projectId}/tasks/${taskId}`)
  },
  dailyLogs: async (projectId: string) => (await api.get<DailyLog[]>(`/construction-projects/${projectId}/daily-logs`)).data,
  saveDailyLog: async (projectId: string, id: string | null, body: Record<string, unknown>) =>
    id
      ? (await api.put<DailyLog>(`/construction-projects/${projectId}/daily-logs/${id}`, body)).data
      : (await api.post<DailyLog>(`/construction-projects/${projectId}/daily-logs`, body)).data,
  changeOrders: async (projectId: string) => (await api.get<ChangeOrder[]>(`/construction-projects/${projectId}/change-orders`)).data,
  saveChangeOrder: async (projectId: string, id: string | null, body: Record<string, unknown>) =>
    id
      ? (await api.put<ChangeOrder>(`/construction-projects/${projectId}/change-orders/${id}`, body)).data
      : (await api.post<ChangeOrder>(`/construction-projects/${projectId}/change-orders`, body)).data,
  decideChangeOrder: async (projectId: string, id: string, approve: boolean, note?: string | null) =>
    (await api.post<ChangeOrder>(`/construction-projects/${projectId}/change-orders/${id}/decision`, { approve, note: note || null })).data,
  cancelChangeOrder: async (projectId: string, id: string) =>
    (await api.post<ChangeOrder>(`/construction-projects/${projectId}/change-orders/${id}/cancel`)).data,
  budget: async (projectId: string) => (await api.get<BudgetSummary>(`/construction-projects/${projectId}/budget`)).data,
  milestones: async (projectId: string) => (await api.get<Milestone[]>(`/construction-projects/${projectId}/milestones`)).data,
  saveMilestone: async (projectId: string, id: string | null, body: Record<string, unknown>) =>
    id
      ? (await api.put<Milestone>(`/construction-projects/${projectId}/milestones/${id}`, body)).data
      : (await api.post<Milestone>(`/construction-projects/${projectId}/milestones`, body)).data,
  deleteMilestone: async (projectId: string, id: string) => {
    await api.delete(`/construction-projects/${projectId}/milestones/${id}`)
  },
  issues: async (projectId: string) => (await api.get<ProjectIssue[]>(`/construction-projects/${projectId}/issues`)).data,
  saveIssue: async (projectId: string, id: string | null, body: Record<string, unknown>) =>
    id
      ? (await api.put<ProjectIssue>(`/construction-projects/${projectId}/issues/${id}`, body)).data
      : (await api.post<ProjectIssue>(`/construction-projects/${projectId}/issues`, body)).data,
  deleteIssue: async (projectId: string, id: string) => {
    await api.delete(`/construction-projects/${projectId}/issues/${id}`)
  },
  documents: async (projectId: string) => (await api.get<ProjectDocument[]>(`/construction-projects/${projectId}/documents`)).data,
  uploadDocument: async (projectId: string, file: File, details: Record<string, unknown>) => {
    const form = new FormData()
    form.append('file', file)
    for (const [key, value] of Object.entries(details)) {
      if (value != null && String(value).trim() !== '') form.append(key, String(value).trim())
    }
    return (await api.post<ProjectDocument>(`/construction-projects/${projectId}/documents`, form)).data
  },
  /** Read with the sign-in through `openProtectedFile`: the file is private. */
  documentFilePath: (projectId: string, id: string) => `/construction-projects/${projectId}/documents/${id}/file`,
  deleteDocument: async (projectId: string, id: string) => {
    await api.delete(`/construction-projects/${projectId}/documents/${id}`)
  }
}
