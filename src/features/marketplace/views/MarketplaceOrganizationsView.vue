<template>
  <div class="min-h-screen bg-violet-50 text-gray-900">
    <!-- Same top banner as real-estate home: GOLD sponsors for this organization type -->
    <div
      v-if="config?.type"
      class="bg-white border-b border-gray-200"
    >
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <AdSpace
          v-if="currentTopBannerAds && currentTopBannerAds.length > 0"
          size="banner"
          :ad-contents="currentTopBannerAds"
        />
        <AdSpace v-else size="banner" />
      </div>
    </div>

    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <PageHeader :eyebrow="$t('directory.eyebrow')" :title="pageTitle" :subtitle="$t('marketplace.organizationsByType')" />
      <nav class="-mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-1" :aria-label="$t('directory.browseByType')" data-testid="directory-chips">
        <router-link v-for="c in directoryCategories" :key="c.slug" :to="localized(`/directory/${c.slug}`)" class="shrink-0 rounded-full border px-4 py-2.5 text-xs font-semibold" :class="config?.type === c.type ? 'border-primary-600 bg-primary-600 text-white' : 'border-gray-300 bg-white text-gray-700 hover:border-primary-300'">{{ $t(c.labelKey) }}</router-link>
      </nav>

      <div v-if="!loading && !error && config?.type" class="mb-6 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex w-full flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
            <div v-if="config?.type === 'SUPPLIER' && supplierSubcategories.length" class="w-full sm:w-56 shrink-0">
              <label for="marketplace-supplier-subcat" class="mb-1 block text-xs font-medium text-gray-500">
                {{ $t('marketplace.materialSubcategory') }}
              </label>
              <select
                id="marketplace-supplier-subcat"
                v-model="selectedSubcategoryId"
                class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/60"
                @change="onSubcategoryFilterChange"
              >
                <option value="">{{ $t('marketplace.allSubcategories') }}</option>
                <option v-for="s in supplierSubcategories" :key="s.id" :value="s.id">
                  {{ s.name }}
                </option>
              </select>
            </div>
            <div class="w-full sm:max-w-md flex-1">
              <label for="marketplace-org-search" class="sr-only">{{ $t('common.search') }}</label>
              <input
                id="marketplace-org-search"
                v-model.trim="searchQuery"
                type="search"
                :placeholder="$t('home.searchCompanies')"
                class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-400/60"
              />
            </div>
          </div>
          <p class="text-xs text-gray-500">
            Showing {{ paginationStart }}-{{ paginationEnd }} of {{ filteredOrganizations.length }}
          </p>
        </div>
      </div>

      <div v-if="loading" class="flex justify-center py-16">
        <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-gray-200" />
      </div>

      <div v-else-if="error" class="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-700">
        {{ error }}
      </div>

      <div v-else-if="!organizations.length" class="rounded-lg border border-gray-200 bg-white/50 p-8 text-center text-gray-500">
        {{ $t('marketplace.noOrganizations') }}
      </div>

      <div v-else-if="!filteredOrganizations.length" class="rounded-lg border border-gray-200 bg-white/50 p-8 text-center text-gray-500">
        {{ $t('home.noCompaniesMatch') }}
      </div>

      <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <div
          v-for="org in paginatedOrganizations"
          :key="org.id"
          :class="[
            'group hover-lift relative overflow-hidden rounded-2xl bg-white',
            orgCardBorderClass(org),
            'hover:border-primary-400'
          ]"
        >
          <div :class="orgCardTopBarClass(org)" />
          <div
            v-if="org.isSponsored && isPremierListingTier(org.sponsorshipType)"
            class="absolute top-3 right-3 z-10 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wide bg-gold-400 text-primary-950 shadow-md ring-1 ring-white/60"
          >
            {{ $t('property.premier') }}
          </div>
          <div
            class="p-4 sm:p-5 cursor-pointer"
            role="link"
            tabindex="0"
            @click="goToOrganization(org)"
            @keydown.enter.prevent="goToOrganization(org)"
          >
            <div class="flex items-start gap-4">
              <div
                v-if="org.logoUrl"
                class="flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-gray-100 border border-gray-200"
              >
                <img
                  :src="mediaUrl(org.logoUrl)"
                  :alt="org.name"
                  class="w-full h-full object-contain"
                />
              </div>
              <div
                v-else
                class="flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-gray-100 border border-gray-200 flex items-center justify-center text-2xl font-bold text-gray-900"
              >
                {{ (org.name || 'O').charAt(0).toUpperCase() }}
              </div>
              <div class="min-w-0 flex-1">
                <h2
                  class="text-base sm:text-lg font-bold leading-snug text-gray-900 line-clamp-2"
                  :class="{ 'pr-16': org.isSponsored && isPremierListingTier(org.sponsorshipType) }"
                >
                  {{ org.name }}
                  <VerifiedBadge :level="getVerificationLevel(org)" size="sm" />
                </h2>
                <p class="mt-1 inline-flex rounded-full border border-gray-300 px-2 py-0.5 text-[11px] uppercase tracking-wide text-gray-600">
                  {{ getOrganizationTypeLabel(org.type) }}
                </p>
                <div
                  v-if="org.type === 'SUPPLIER' && org.supplierSubcategories?.length"
                  class="mt-2 flex flex-wrap gap-1.5"
                >
                  <span
                    v-for="sc in org.supplierSubcategories"
                    :key="sc.id"
                    class="inline-flex rounded-full border border-primary-200 bg-primary-50 px-2 py-0.5 text-[10px] font-medium text-primary-700"
                  >
                    {{ sc.name }}
                  </span>
                </div>
                <p v-if="locationLabel(org)" class="text-xs text-gray-500 mt-2">
                  {{ locationLabel(org) }}
                </p>
              </div>
            </div>

            <p v-if="org.description" class="mt-4 text-sm text-gray-600 line-clamp-2 min-h-[2.5rem]">
              {{ org.description }}
            </p>
            <p v-else class="mt-4 text-sm text-gray-500 min-h-[2.5rem]">
              {{ org.address || '-' }}
            </p>

            <div class="mt-4 space-y-2 text-sm text-gray-600">
              <div v-if="primaryPhone(org)" class="flex items-center gap-2.5">
                <span class="material-icons !text-[18px] leading-none text-primary-500" aria-hidden="true">call</span>
                <span class="truncate">{{ primaryPhone(org) }}</span>
              </div>
              <div v-if="org.email" class="flex items-center gap-2.5">
                <span class="material-icons !text-[18px] leading-none text-primary-500" aria-hidden="true">mail_outline</span>
                <span class="truncate">{{ org.email }}</span>
              </div>
              <div v-if="org.website" class="flex items-center gap-2.5">
                <span class="material-icons !text-[18px] leading-none text-primary-500" aria-hidden="true">language</span>
                <span class="truncate">{{ normalizedWebsite(org.website) }}</span>
              </div>
            </div>

            <div class="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
              <span class="text-sm font-semibold text-primary-700">{{ $t('common.viewDetails') }}</span>
              <span class="material-icons !text-[18px] text-primary-600 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true">arrow_forward</span>
            </div>
          </div>
          <div
            v-if="hasOrgSocial(org)"
            class="px-4 pb-4 border-t border-gray-100 bg-white/40"
            @click.stop
          >
            <OrganizationSocialLinks
              compact
              :facebook-url="org.facebookUrl"
              :instagram-url="org.instagramUrl"
              :linkedin-url="org.linkedinUrl"
              :twitter-url="org.twitterUrl"
              :youtube-url="org.youtubeUrl"
            />
          </div>
        </div>
      </div>

      <div
        v-if="!loading && !error && filteredOrganizations.length > pageSize"
        class="mt-6 flex items-center justify-center gap-2"
      >
        <button
          type="button"
          @click="goToPreviousPage"
          :disabled="currentPage <= 1"
          class="px-3 py-1.5 rounded-md border border-gray-300 text-sm text-gray-700 hover:border-primary-400 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Previous
        </button>
        <span class="text-xs text-gray-500">Page {{ currentPage }} / {{ totalPages }}</span>
        <button
          type="button"
          @click="goToNextPage"
          :disabled="currentPage >= totalPages"
          class="px-3 py-1.5 rounded-md border border-gray-300 text-sm text-gray-700 hover:border-primary-400 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Next
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { companyPath } from '@/shared/publicPaths'
import PageHeader from '@/shared/components/PageHeader.vue'
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { stripLocale } from '@/i18n/localeRoutes'
import { useI18n } from 'vue-i18n'
import api, { mediaUrl } from '@/shared/api/client'
import { formatOrganizationPhones, getVerificationLevel } from '@/shared/utils'
import { isGoldListingTier, isPremierListingTier } from '@/shared/utils/sponsorshipTier'
import { DIRECTORY_CATEGORIES as directoryCategories } from '@/features/directory/directoryCategories'
import { useAds } from '@/shared/composables/useAds'
import { AdSpace, VerifiedBadge } from '@/shared/components'
import OrganizationSocialLinks from '@/shared/components/OrganizationSocialLinks.vue'

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const { loadAllAds, goldSponsorBannerAdsForOrganizationType } = useAds()

const categoryToType = {
  banks: { type: 'BANK', titleKey: 'nav.marketplaceBanks' },
  insurance: { type: 'INSURANCE', titleKey: 'nav.marketplaceInsurance' },
  contractors: { type: 'CONTRACTOR', titleKey: 'nav.marketplaceContractors' },
  'consultants-and-architects': { type: 'CONSULTANT_ARCHITECT', titleKey: 'nav.marketplaceConsultantsArchitects' },
  suppliers: { type: 'SUPPLIER', titleKey: 'nav.marketplaceSuppliers' },
  'finishing-work': { type: 'FINISHING_CONTRACTOR', titleKey: 'nav.marketplaceFinishingWork' },
  developers: { type: 'REAL_ESTATE_COMPANY', titleKey: 'directory.types.developers' },
  media: { type: 'MEDIA_COMPANY', titleKey: 'directory.types.media' }
}

const typeLabelKeys = {
  BANK: 'nav.marketplaceBanks',
  INSURANCE: 'nav.marketplaceInsurance',
  CONTRACTOR: 'nav.marketplaceContractors',
  SUPPLIER: 'nav.marketplaceSuppliers',
  FINISHING_CONTRACTOR: 'nav.marketplaceFinishingWork',
  MEDIA_COMPANY: 'admin.typeMediaCompany',
  CONSULTANT_ARCHITECT: 'nav.marketplaceConsultantsArchitects',
  DEVELOPER: 'admin.typeDeveloper',
  REAL_ESTATE_COMPANY: 'admin.typeRealEstate'
}

const config = computed(() => {
  // stripLocale first: under /am the raw path is /am/marketplace/banks, which this regex
  // does not match, so the category came out as the whole path and no organisation type
  // was ever queried. Every comparison against a literal route needs the prefix removed.
  const category =
    route.params.category || stripLocale(route.path).replace(/^\/(marketplace|directory)\/?/, '') || ''
  return categoryToType[category] || null
})

function localized(p) {
  return `${locale.value === 'am' ? '/am' : ''}${p}`
}

const pageTitle = computed(() => {
  if (!config.value) return t('directory.title')
  return t(config.value.titleKey)
})

const topGoldBannerPool = computed(() => {
  const orgType = config.value?.type
  if (!orgType) return []
  return goldSponsorBannerAdsForOrganizationType(orgType)
})

const currentTopBannerAdIndex = ref(0)

const currentTopBannerAds = computed(() => {
  const pool = topGoldBannerPool.value
  if (pool.length === 0) return []
  const ads = []
  const start = currentTopBannerAdIndex.value % pool.length
  for (let i = 0; i < 2; i++) {
    ads.push(pool[(start + i) % pool.length])
  }
  return ads
})

let bannerRotationInterval = null

const organizations = ref([])
const loading = ref(true)
const error = ref(null)
const searchQuery = ref('')
const supplierSubcategories = ref([])
const selectedSubcategoryId = ref('')
const currentPage = ref(1)
const pageSize = 9

function onSubcategoryFilterChange() {
  currentPage.value = 1
  void loadOrganizationsKeepFilters()
}

const filteredOrganizations = computed(() => {
  const list = Array.isArray(organizations.value) ? organizations.value : []
  const query = (searchQuery.value || '').trim().toLowerCase()
  if (!query) return list
  return list.filter((org) => {
    const subcatNames = (org.supplierSubcategories || []).map((s) => s?.name).filter(Boolean)
    const searchable = [
      org.name,
      org.description,
      org.address,
      org.city,
      org.country,
      org.email,
      org.website,
      org.facebookUrl,
      org.instagramUrl,
      org.linkedinUrl,
      org.twitterUrl,
      org.youtubeUrl,
      ...subcatNames,
      ...formatOrganizationPhones(org)
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return searchable.includes(query)
  })
})

const totalPages = computed(() => {
  const pages = Math.ceil(filteredOrganizations.value.length / pageSize)
  return pages > 0 ? pages : 1
})

const paginatedOrganizations = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredOrganizations.value.slice(start, start + pageSize)
})

const paginationStart = computed(() => {
  if (!filteredOrganizations.value.length) return 0
  return (currentPage.value - 1) * pageSize + 1
})

const paginationEnd = computed(() => {
  if (!filteredOrganizations.value.length) return 0
  return Math.min(currentPage.value * pageSize, filteredOrganizations.value.length)
})

watch(searchQuery, () => {
  currentPage.value = 1
})

watch(totalPages, (pages) => {
  if (currentPage.value > pages) {
    currentPage.value = pages
  }
})

watch(
  () => config.value?.type,
  () => {
    currentTopBannerAdIndex.value = 0
  }
)

const getOrganizationTypeLabel = (type) => {
  if (!type) return ''
  if (typeLabelKeys[type]) return t(typeLabelKeys[type])
  return type
}

const primaryPhone = (org) => {
  const phones = formatOrganizationPhones(org)
  return phones.length ? phones[0] : ''
}

const locationLabel = (org) => {
  const cityCountry = [org.city, org.country].filter(Boolean).join(', ')
  if (cityCountry) return cityCountry
  return org.address || ''
}


const normalizedWebsite = (website) => {
  if (!website) return ''
  return String(website).replace(/^https?:\/\//i, '').replace(/\/$/, '')
}

function hasOrgSocial(org) {
  if (!org) return false
  return ['facebookUrl', 'instagramUrl', 'linkedinUrl', 'twitterUrl', 'youtubeUrl'].some((k) =>
    String(org[k] || '').trim()
  )
}

function orgCardBorderClass(org) {
  if (org?.isSponsored && isPremierListingTier(org.sponsorshipType)) {
    return 'border-2 border-gray-200'
  }
  if (org?.isSponsored) {
    return 'border border-gray-200 ring-1 ring-gray-200'
  }
  return 'border border-gray-200'
}

function orgCardTopBarClass(org) {
  if (org?.isSponsored && isPremierListingTier(org.sponsorshipType)) {
    return 'h-1 w-full bg-gradient-to-r from-gold-500 via-gold-400 to-amber-300'
  }
  if (org?.isSponsored && isGoldListingTier(org.sponsorshipType)) {
    return 'h-1 w-full bg-gradient-to-r from-gold-400 via-gold-300 to-gold-200'
  }
  return 'h-1 w-full bg-gradient-to-r from-primary-600 via-primary-400 to-primary-200'
}

function goToOrganization(org) {
  const path = localized(companyPath(org))
  router.push({ path, query: { from: route.fullPath } })
}

const goToPreviousPage = () => {
  if (currentPage.value > 1) currentPage.value -= 1
}

const goToNextPage = () => {
  if (currentPage.value < totalPages.value) currentPage.value += 1
}

async function loadOrganizations() {
  if (!config.value?.type) {
    organizations.value = []
    loading.value = false
    return
  }
  loading.value = true
  error.value = null
  searchQuery.value = ''
  currentPage.value = 1
  selectedSubcategoryId.value = ''
  try {
    if (config.value.type === 'SUPPLIER') {
      try {
        const subRes = await api.get('/supplier-subcategories')
        supplierSubcategories.value = Array.isArray(subRes.data) ? subRes.data : []
      } catch {
        supplierSubcategories.value = []
      }
    } else {
      supplierSubcategories.value = []
    }
    const res = await api.get('/organizations/marketplace', {
      params: { type: config.value.type }
    })
    organizations.value = Array.isArray(res.data) ? res.data : []
  } catch (e) {
    error.value = e.response?.data?.message || e.message || 'Failed to load organizations'
    organizations.value = []
  } finally {
    loading.value = false
  }
}

async function loadOrganizationsKeepFilters() {
  if (!config.value?.type) {
    organizations.value = []
    loading.value = false
    return
  }
  loading.value = true
  error.value = null
  try {
    const params = { type: config.value.type }
    if (config.value.type === 'SUPPLIER' && selectedSubcategoryId.value) {
      params.subcategoryId = selectedSubcategoryId.value
    }
    const res = await api.get('/organizations/marketplace', { params })
    organizations.value = Array.isArray(res.data) ? res.data : []
  } catch (e) {
    error.value = e.response?.data?.message || e.message || 'Failed to load organizations'
    organizations.value = []
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadAllAds(50)
  loadOrganizations()
  bannerRotationInterval = setInterval(() => {
    if (topGoldBannerPool.value.length > 0) {
      currentTopBannerAdIndex.value =
        (currentTopBannerAdIndex.value + 1) % topGoldBannerPool.value.length
    }
  }, 15000)
})

onUnmounted(() => {
  if (bannerRotationInterval) {
    clearInterval(bannerRotationInterval)
    bannerRotationInterval = null
  }
})

watch(() => route.params.category, loadOrganizations)
watch(() => route.path, loadOrganizations)
</script>
