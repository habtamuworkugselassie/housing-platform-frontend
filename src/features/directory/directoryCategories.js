/**
 * The business directory: one page per organization type. Slugs stay the ones the old
 * /marketplace/<slug> pages used, so links and search results keep working through redirects.
 */
export const DIRECTORY_CATEGORIES = [
  { slug: 'developers', type: 'REAL_ESTATE_COMPANY', labelKey: 'directory.types.developers', textKey: 'directory.typesText.developers', icon: 'apartment' },
  { slug: 'banks', type: 'BANK', labelKey: 'nav.marketplaceBanks', textKey: 'directory.typesText.banks', icon: 'account_balance' },
  { slug: 'insurance', type: 'INSURANCE', labelKey: 'nav.marketplaceInsurance', textKey: 'directory.typesText.insurance', icon: 'shield' },
  { slug: 'contractors', type: 'CONTRACTOR', labelKey: 'nav.marketplaceContractors', textKey: 'directory.typesText.contractors', icon: 'engineering' },
  { slug: 'consultants-and-architects', type: 'CONSULTANT_ARCHITECT', labelKey: 'nav.marketplaceConsultantsArchitects', textKey: 'directory.typesText.consultants', icon: 'architecture' },
  { slug: 'suppliers', type: 'SUPPLIER', labelKey: 'nav.marketplaceSuppliers', textKey: 'directory.typesText.suppliers', icon: 'local_shipping' },
  { slug: 'finishing-work', type: 'FINISHING_CONTRACTOR', labelKey: 'nav.marketplaceFinishingWork', textKey: 'directory.typesText.finishing', icon: 'format_paint' },
  { slug: 'media', type: 'MEDIA_COMPANY', labelKey: 'directory.types.media', textKey: 'directory.typesText.media', icon: 'campaign' }
]

export function directoryPathForType(type) {
  const c = DIRECTORY_CATEGORIES.find((x) => x.type === type)
  return c ? `/directory/${c.slug}` : '/directory'
}
