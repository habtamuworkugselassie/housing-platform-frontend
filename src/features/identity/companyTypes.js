import { DIRECTORY_CATEGORIES } from '@/features/directory/directoryCategories'

/**
 * The portal role a company's staff sign in with, by company type (the backend's
 * OrganizationRoles): real estate -> realtor, bank -> banker, and every other company (supplier,
 * contractor, consultant/architect, insurer, media, finishing trades) shares the supplier portal.
 */
export const portalRoleOf = (type) => (type === 'REAL_ESTATE_COMPANY' ? 'REALTOR' : type === 'BANK' ? 'BANKER' : 'SUPPLIER')

/** The company types an account with this role can run, with their directory labels. */
export const companyTypesForRole = (role) => DIRECTORY_CATEGORIES.filter((c) => portalRoleOf(c.type) === role)

/** The roles that are company accounts. */
export const COMPANY_ROLES = ['REALTOR', 'BANKER', 'SUPPLIER']
