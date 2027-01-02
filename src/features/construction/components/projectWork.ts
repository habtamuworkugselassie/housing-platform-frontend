import { recordStatusLabel } from '@/shared/publicLabels'
import { tr } from '@/i18n/autoText'
import { formatPrice } from '@/shared/utils'
import { day } from '@/shared/utils/deviceTime'

/** What the panels of a project's work (tasks, milestones, issues, documents) share. */

/** "IN_PROGRESS" -> "In progress", in the reader's language. The values are the server's. */
export const label = (v?: string | null) => (v ? recordStatusLabel(v) : '')
export const options = (values: string[] = []) => values.map((v) => ({ value: v, label: label(v) }))
export const formatDate = (d?: string | null) => day(d)?.toLocaleDateString() ?? ''
/** An empty box is "no value" for the server, not an empty text. */
export const body = (v: Record<string, unknown>) => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x === '' ? null : x]))
export const failure = (e: any) => e?.response?.data?.message || tr('The action could not be completed')
export const phaseOptions = (phases: { id: string; name: string }[]) => phases.map((p) => ({ value: p.id, label: p.name }))
/** A sum in the project's currency; an empty one is a dash, not a zero. */
export const money = (v?: number | null, currency?: string | null) => (v == null ? '—' : formatPrice(v, currency || 'ETB'))
