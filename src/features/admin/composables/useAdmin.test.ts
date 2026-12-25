import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAdminOrganizations } from './useAdmin'
import { adminApi } from '../api/admin.api'

vi.mock('../api/admin.api', () => ({
  adminApi: {
    patchOrganizationDocumentReviews: vi.fn(),
    updateOrganization: vi.fn(),
    approveOrganization: vi.fn(),
    uploadOrganizationDocument: vi.fn()
  }
}))

/**
 * An admin's actions on a company: the screen gets what the server returned, and a refusal reaches
 * the screen. (They once went through a helper that lost both: a saved review showed "Could not
 * save the document review", and a refused update closed the form as if it had saved.)
 */
describe('useAdminOrganizations actions', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns the organization the server sent after a document review', async () => {
    vi.mocked(adminApi.patchOrganizationDocumentReviews).mockResolvedValue({ id: 'o1', tinRegistrationReviewStatus: 'APPROVED' })
    const { patchOrganizationDocumentReviews } = useAdminOrganizations()
    const updated = await patchOrganizationDocumentReviews('o1', { tinRegistrationReviewStatus: 'APPROVED' })
    expect(updated.tinRegistrationReviewStatus).toBe('APPROVED')
  })

  it('throws the refusal of an update, an approval and a review to the screen', async () => {
    const refusal = { response: { data: { message: 'Another company already holds this TIN' } } }
    const { updateOrganization, approveOrganization, patchOrganizationDocumentReviews } = useAdminOrganizations()
    vi.mocked(adminApi.updateOrganization).mockRejectedValueOnce(refusal)
    await expect(updateOrganization('o1', { tinNumber: '0058735690' })).rejects.toBe(refusal)
    vi.mocked(adminApi.approveOrganization).mockRejectedValueOnce(refusal)
    await expect(approveOrganization('o1')).rejects.toBe(refusal)
    vi.mocked(adminApi.patchOrganizationDocumentReviews).mockRejectedValueOnce(refusal)
    await expect(patchOrganizationDocumentReviews('o1', {})).rejects.toBe(refusal)
  })

  it('gives the organization back after a document upload', async () => {
    vi.mocked(adminApi.uploadOrganizationDocument).mockResolvedValue({ data: { id: 'o1', tinRegistration: '/api/v1/uploads/x.pdf' } } as any)
    const { uploadOrganizationDocument } = useAdminOrganizations()
    expect((await uploadOrganizationDocument('o1', 'TIN_REGISTRATION', new File(['x'], 't.pdf'))).tinRegistration).toBe('/api/v1/uploads/x.pdf')
  })
})
