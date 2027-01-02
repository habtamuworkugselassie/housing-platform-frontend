/**
 * Construction API Types
 */
import type { Currency } from '@/shared/types'

export interface ConstructionProjectRequest {
  name: string
  description?: string
  type: string
  currency: Currency
  budget?: number
  startDate?: string
  plannedEndDate?: string
  locationAddress?: string
  locationCity?: string
  locationCountry?: string
}

export interface ConstructionProjectResponse {
  id: string
  name: string
  description?: string
  type: string
  status: string
  currency: Currency
  budget?: number
  totalCost?: number
  startDate?: string
  plannedEndDate?: string
  locationAddress?: string
  locationCity?: string
  locationCountry?: string
  overallCompletionPercentage?: number
  completedPhases?: number
  totalPhases?: number
  phases?: ConstructionPhaseResponse[]
}

export interface ConstructionPhaseRequest {
  name: string
  description?: string
  type: string
  sequence: number
  budget?: number
  plannedEndDate?: string
  notes?: string
}

export interface ConstructionPhaseResponse {
  id: string
  name: string
  description?: string
  type: string
  sequence: number
  status: string
  budget?: number
  actualCost?: number
  completionPercentage?: number
  startDate?: string
  plannedEndDate?: string
  notes?: string
}

export interface MaterialOrderRequest {
  supplierId: string
  projectId?: string
  currency: Currency
  expectedDeliveryDate?: string
  taxAmount?: number
  shippingCost?: number
  deliveryAddress?: string
  notes?: string
  items: MaterialOrderItemRequest[]
}

export interface MaterialOrderItemRequest {
  materialName: string
  category: string
  unit: string
  quantity: number
  unitPrice: number
}

export interface MaterialOrderResponse {
  id: string
  orderNumber: string
  supplierId: string
  supplierName?: string
  projectId?: string
  projectName?: string
  status: string
  currency: Currency
  totalAmount: number
  orderDate: string
  expectedDeliveryDate?: string
  items?: MaterialOrderItemResponse[]
}

export interface MaterialOrderItemResponse {
  id: string
  materialName: string
  category: string
  unit: string
  quantity: number
  unitPrice: number
  totalPrice: number
}

export interface MaterialInventoryRequest {
  materialName: string
  category: string
  quantityOnHand: number
  unit: string
  unitPrice: number
  currency: Currency
  reorderLevel?: number
  location?: string
  notes?: string
}

export interface MaterialInventoryResponse {
  id: string
  materialName: string
  category: string
  quantityOnHand: number
  unit: string
  unitPrice: number
  currency: Currency
  reorderLevel?: number
  location?: string
  notes?: string
}

export interface MaterialUsageRequest {
  projectId?: string
  phaseId?: string
  materialName: string
  category: string
  quantity: number
  unit: string
  unitCost: number
  currency: Currency
  usageDate: string
  location?: string
  notes?: string
}

export interface MaterialUsageResponse {
  id: string
  projectId?: string
  projectName?: string
  phaseId?: string
  phaseName?: string
  materialName: string
  category: string
  quantity: number
  unit: string
  unitCost: number
  totalCost: number
  currency: Currency
  usageDate: string
  location?: string
  notes?: string
}

// Bills of quantities
export interface BoQItemRequest {
  /** A kept line's id when editing: it keeps its orders and links. */
  id?: string | null
  itemName?: string
  description?: string
  unit?: string
  quantity: number
  unitPrice?: number | null
  materialId?: string | null
  /** Marketplace listing the line is priced from; name, unit and price come from it when omitted. */
  listingId?: string | null
  categoryId?: string | null
  sequence?: number
  section?: string | null
  /** Blank: the server numbers the line in its section. */
  itemNumber?: string | null
  kind?: string | null
  phaseId?: string | null
  wastagePercent?: number | null
  /** What one unit costs, part by part; when given, the server sets the unit price from it. */
  components?: BoqRateComponent[]
}

export interface BoqRateComponent {
  id?: string
  kind: string
  description: string
  quantityPerUnit: number
  unit?: string | null
  rate: number
  listingId?: string | null
}

export interface BoqCostPart {
  key: string | null
  label: string | null
  amount: number
}

/** The server's figures for a bill: nothing here is added up by a screen. */
export interface BoqCostSummary {
  measured: number
  provisionalSums: number
  primeCost: number
  daywork: number
  lines: number
  overhead: number
  profit: number
  contingency: number
  total: number
  bySection: BoqCostPart[]
  byPhase: BoqCostPart[]
  byCost: BoqCostPart[]
}

/** What approving a bill does, shown before the person agrees. */
export interface BoqApprovalPreview {
  phases: { phaseId: string; phaseName: string; currentBudget: number | null; newBudget: number | null }[]
  replaces: string | null
  replacesName: string | null
  /** The amount of lines that name no phase: in no budget. */
  unallocated: number
}

export interface BoQItemResponse {
  id: string
  itemName: string
  description?: string | null
  unit: string
  quantity: number
  unitPrice: number
  totalPrice: number
  materialId?: string | null
  listingId?: string | null
  categoryId?: string | null
  sequence?: number
  listingTitle?: string | null
  listingSlug?: string | null
  sellerName?: string | null
  categoryName?: string | null
  currentUnitPrice?: number | null
  listingAvailable?: boolean | null
  orderedQuantity?: number | null
  deliveredQuantity?: number | null
  section?: string | null
  itemNumber?: string | null
  kind?: string | null
  phaseId?: string | null
  phaseName?: string | null
  wastagePercent?: number | null
  /** The quantity to order: the measured quantity with its wastage (the server's). */
  orderQuantity?: number | null
  components?: BoqRateComponent[]
}

export interface BillOfQuantitiesRequest {
  name: string
  description?: string
  propertyId?: string | null
  projectId?: string | null
  /** The plan, drawing or model (a version of it) the bill is measured from. */
  designDocumentId?: string | null
  markupMethod?: string | null
  overheadPercent?: number | null
  profitPercent?: number | null
  contingencyPercent?: number | null
  items: BoQItemRequest[]
}

export interface BillOfQuantitiesResponse {
  id: string
  propertyId?: string | null
  projectId?: string | null
  name: string
  description?: string | null
  status: string
  totalEstimatedCost: number
  items: BoQItemResponse[]
  overheadPercent?: number | null
  profitPercent?: number | null
  contingencyPercent?: number | null
  designDocumentId?: string | null
  designDocumentName?: string | null
  designDocumentVersion?: number | null
  /** False once a newer version of the design was uploaded after the bill was made from it. */
  designDocumentLatest?: boolean | null
  markupMethod?: string | null
  replacedById?: string | null
  preparedBy?: string | null
  preparedByName?: string | null
  approvedBy?: string | null
  approvedByName?: string | null
  approvedAt?: string | null
  version?: number | null
  canApprove?: boolean
  summary?: BoqCostSummary
  createdAt?: string
  updatedAt?: string
}
