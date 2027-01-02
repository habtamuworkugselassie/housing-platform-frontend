import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const work = vi.hoisted(() => ({
  milestones: vi.fn(),
  saveMilestone: vi.fn(),
  deleteMilestone: vi.fn(),
  issues: vi.fn(),
  team: vi.fn(),
  saveIssue: vi.fn(),
  deleteIssue: vi.fn(),
  documents: vi.fn(),
  uploadDocument: vi.fn(),
  deleteDocument: vi.fn(),
  documentFilePath: (p: string, id: string) => `/construction-projects/${p}/documents/${id}/file`
}))
vi.mock('../api/construction.api', async (orig) => ({ ...(await orig<object>()), projectWorkApi: work }))
const openProtectedFile = vi.hoisted(() => vi.fn())
vi.mock('@/shared/api/protectedFile', () => ({ openProtectedFile }))

import ProjectMilestonesPanel from './ProjectMilestonesPanel.vue'
import ProjectIssuesPanel from './ProjectIssuesPanel.vue'
import ProjectDocumentsPanel from './ProjectDocumentsPanel.vue'

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', missingWarn: false, fallbackWarn: false, messages: { en: {} } })
const choices = {
  taskStatuses: [],
  priorities: ['LOW', 'MEDIUM', 'HIGH'],
  teamRoles: [],
  milestoneStatuses: ['PENDING', 'ACHIEVED'],
  issueTypes: ['ISSUE', 'RISK'],
  issueSeverities: ['LOW', 'MEDIUM', 'HIGH'],
  issueStatuses: ['OPEN', 'RESOLVED'],
  documentTypes: ['PERMIT', 'OTHER'],
  // The issue's own priorities, not the task's.
  issuePriorities: ['LOW', 'MEDIUM', 'URGENT'],
  defaults: { issueType: 'ISSUE', issueSeverity: 'MEDIUM', issuePriority: 'MEDIUM', documentType: 'OTHER' }
}
const phases = [{ id: 'ph1', name: 'Foundation' }]
const mountPanel = (c: any, readOnly = false) =>
  mount(c, { props: { projectId: 'p1', phases, choices, readOnly }, global: { plugins: [i18n], mocks: { $tr: (v: string) => v, $trv: (v: string) => v } } })

beforeEach(() => {
  Object.values(work).forEach((f: any) => f.mockReset?.().mockResolvedValue(undefined))
  work.milestones.mockResolvedValue([{ id: 'm1', name: 'Roof on', targetDate: '2026-12-01', status: 'PENDING', critical: true, overdue: true }])
  work.team.mockResolvedValue([{ id: 'tm1', userId: 'u1', name: 'Abebe Tesfaye', role: 'FOREMAN' }])
  work.issues.mockResolvedValue([{ id: 'i1', title: 'Late cement', description: 'x', type: 'RISK', severity: 'HIGH', status: 'OPEN', priority: 'MEDIUM', overdue: true, open: true }])
  work.documents.mockResolvedValue([
    { id: 'd2', name: 'Permit', documentType: 'PERMIT', fileName: 'permit-v2.pdf', versionNumber: 2, latest: true },
    { id: 'd1', name: 'Permit', documentType: 'PERMIT', fileName: 'permit.pdf', versionNumber: 1, latest: false }
  ])
})

describe('ProjectMilestonesPanel', () => {
  it('marks a critical milestone and one past its date, and adds one with its date', async () => {
    const w = mountPanel(ProjectMilestonesPanel)
    await flushPromises()
    expect(w.find('[data-testid="milestone-critical-m1"]').exists()).toBe(true)
    expect(w.find('[data-testid="milestone-overdue-m1"]').exists()).toBe(true)
    await w.find('[data-testid="milestone-add-open"]').trigger('click')
    await w.find('[data-testid="milestone-add-name"]').setValue('Handover')
    await w.find('[data-testid="milestone-add-targetDate"]').setValue('2027-06-30')
    await w.find('[data-testid="milestone-add-form"]').trigger('submit')
    await flushPromises()
    expect(work.saveMilestone).toHaveBeenCalledWith('p1', null, expect.objectContaining({ name: 'Handover', targetDate: '2027-06-30', phaseId: null, critical: false }))
  })
})

describe('ProjectIssuesPanel', () => {
  it('reports an issue given to a team member, with its type and severity', async () => {
    const w = mountPanel(ProjectIssuesPanel)
    await flushPromises()
    expect(w.find('[data-testid="issues-summary"]').text()).toBe('1 open · 1 overdue')
    await w.find('[data-testid="issue-add-open"]').trigger('click')
    expect(w.find('[data-testid="issue-add-assignedTo"]').findAll('option').map((o) => o.text())).toEqual(['—', 'Abebe Tesfaye'])
    expect(w.find('[data-testid="issue-add-priority"]').findAll('option').map((o) => o.attributes('value'))).toEqual(['', 'LOW', 'MEDIUM', 'URGENT'])
    await w.find('[data-testid="issue-add-title"]').setValue('Crane down')
    await w.find('[data-testid="issue-add-description"]').setValue('Hydraulics failed')
    await w.find('[data-testid="issue-add-type"]').setValue('RISK')
    await w.find('[data-testid="issue-add-assignedTo"]').setValue('u1')
    await w.find('[data-testid="issue-add-form"]').trigger('submit')
    await flushPromises()
    expect(work.saveIssue).toHaveBeenCalledWith('p1', null, expect.objectContaining({ title: 'Crane down', type: 'RISK', severity: 'MEDIUM', assignedTo: 'u1', dueDate: null }))
  })
})

describe('ProjectDocumentsPanel', () => {
  it('lists every version, uploads a file with its details and opens one with the sign-in', async () => {
    const w = mountPanel(ProjectDocumentsPanel)
    await flushPromises()
    expect(w.find('[data-testid="document-old-d1"]').exists()).toBe(true)
    expect(w.find('[data-testid="document-old-d2"]').exists()).toBe(false)

    await w.find('[data-testid="document-open-d2"]').trigger('click')
    // With the file's own name, so a Word or Excel file is saved under it.
    expect(openProtectedFile).toHaveBeenCalledWith('/construction-projects/p1/documents/d2/file', 'permit-v2.pdf')

    await w.find('[data-testid="document-add-open"]').trigger('click')
    // No file, nothing sent.
    expect(w.find('[data-testid="document-add-submit"]').attributes('disabled')).toBeDefined()
    const file = new File(['%PDF'], 'permit-v3.pdf', { type: 'application/pdf' })
    const input = w.find('[data-testid="document-add-file"]')
    Object.defineProperty(input.element, 'files', { value: [file] })
    await input.trigger('change')
    await w.find('[data-testid="document-add-name"]').setValue('Permit')
    await w.find('[data-testid="document-add-documentType"]').setValue('PERMIT')
    await w.find('[data-testid="document-add-form"]').trigger('submit')
    await flushPromises()
    expect(work.uploadDocument).toHaveBeenCalledWith('p1', file, expect.objectContaining({ name: 'Permit', documentType: 'PERMIT' }))
  })

  it('uploads the next version of a document from its row, and refuses a file over 50 MB', async () => {
    const w = mountPanel(ProjectDocumentsPanel)
    await flushPromises()
    // Only the latest version offers a new one.
    expect(w.find('[data-testid="document-version-d1-open"]').exists()).toBe(false)
    await w.find('[data-testid="document-version-d2-open"]').trigger('click')
    const input = w.find('[data-testid="document-version-d2-file"]')
    const file = new File(['%PDF'], 'permit-v3.pdf', { type: 'application/pdf' })
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')
    await w.find('[data-testid="document-version-d2-form"]').trigger('submit')
    await flushPromises()
    expect(work.uploadDocument).toHaveBeenCalledWith('p1', file, expect.objectContaining({ versionOf: 'd2' }))

    await w.find('[data-testid="document-version-d2-open"]').trigger('click')
    const big = new File(['x'], 'video.mp4', { type: 'video/mp4' })
    Object.defineProperty(big, 'size', { value: 51 * 1024 * 1024 })
    const input2 = w.find('[data-testid="document-version-d2-file"]')
    Object.defineProperty(input2.element, 'files', { value: [big], configurable: true })
    await input2.trigger('change')
    await w.find('[data-testid="document-version-d2-form"]').trigger('submit')
    await flushPromises()
    expect(w.find('[data-testid="document-version-d2-error"]').text()).toContain('larger than 50 MB')
    expect(work.uploadDocument).toHaveBeenCalledTimes(1)
  })

  it('shows a document list that cannot be read as an error', async () => {
    work.documents.mockReset().mockRejectedValueOnce({ response: { data: { message: 'No access' } } })
    const w = mountPanel(ProjectDocumentsPanel)
    await flushPromises()
    expect(w.find('[data-testid="documents-error"]').text()).toBe('No access')
  })

  it('a member waiting for approval can open a document but not upload or delete', async () => {
    const w = mountPanel(ProjectDocumentsPanel, true)
    await flushPromises()
    expect(w.find('[data-testid="document-open-d2"]').exists()).toBe(true)
    expect(w.find('[data-testid="document-add-open"]').exists()).toBe(false)
    expect(w.find('[data-testid="document-delete-d2-open"]').exists()).toBe(false)
  })
})
