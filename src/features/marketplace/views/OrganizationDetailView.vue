<template>
  <div class="min-h-screen bg-violet-50 text-gray-900">
    <div v-if="loading" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div class="text-center">
        <div class="inline-block h-12 w-12 animate-spin rounded-full border-b-2 border-gray-200" />
        <p class="mt-4 text-gray-500">Loading organization details...</p>
      </div>
    </div>

    <div v-else-if="error" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div class="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-700">
        {{ error }}
      </div>
    </div>

    <div v-else-if="organization" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <Breadcrumbs :crumbs="breadcrumbs" />

      <button
        @click="goBack"
        type="button"
        class="mb-5 inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 transition-colors hover:border-primary-300 hover:bg-primary-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
      >
        <span aria-hidden="true">&larr;</span>
        <span>{{ $t('common.back') }}</span>
      </button>

      <section class="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <!-- Media frame. `on-dark` keeps the overlay chrome white: the light
             theme layer would otherwise recolour it to ink over the photo. -->
        <div v-if="currentMedia" class="on-dark relative h-56 sm:h-72 lg:h-80 bg-gray-900">
          <img
            v-if="!currentMediaIsVideo"
            :src="currentMediaUrl"
            :alt="organization.name"
            class="h-full w-full object-contain"
          />
          <video
            v-else
            :key="currentMediaUrl"
            :src="currentMediaUrl"
            class="h-full w-full object-contain"
            muted
            playsinline
            controls
            preload="metadata"
          />

          <!-- A short scrim so the thumbnails read over a light photo. -->
          <div
            v-if="galleryMedia.length > 1"
            class="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/60 to-transparent"
          />

          <button
            v-if="galleryMedia.length > 1"
            type="button"
            :aria-label="$t('common.previous')"
            class="absolute left-2 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-lg text-white hover:bg-black/75"
            @click="previousMedia"
          >
            <span aria-hidden="true">&lt;</span>
          </button>
          <button
            v-if="galleryMedia.length > 1"
            type="button"
            :aria-label="$t('common.next')"
            class="absolute right-2 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-lg text-white hover:bg-black/75"
            @click="nextMedia"
          >
            <span aria-hidden="true">&gt;</span>
          </button>

          <div
            v-if="galleryMedia.length > 1"
            class="absolute inset-x-0 bottom-0 z-10 flex gap-2 overflow-x-auto px-3 pb-3"
          >
            <button
              v-for="(item, index) in galleryMedia"
              :key="item.id || item.url || index"
              type="button"
              :aria-label="`${organization.name} — ${index + 1}`"
              :aria-current="currentMediaIndex === index"
              :class="[
                'h-11 w-14 shrink-0 overflow-hidden rounded-md border-2 bg-gray-900 transition-opacity',
                currentMediaIndex === index ? 'border-white opacity-100' : 'border-white/30 opacity-70 hover:opacity-100'
              ]"
              @click="currentMediaIndex = index"
            >
              <img
                v-if="!isVideoItem(item)"
                :src="mediaUrl(item.url)"
                :alt="`${organization.name} - Gallery image ${index + 1}`"
                class="h-full w-full object-cover"
                loading="lazy"
              />
              <video
                v-else
                :src="mediaUrl(item.url)"
                class="h-full w-full object-cover"
                muted
                playsinline
                preload="none"
              />
            </button>
          </div>
        </div>

        <!-- Identity block. This used to be absolutely positioned over the photo;
             with a long name, five category chips and a thumbnail strip it grew to
             379px inside a 224px frame and everything piled up on the image. In
             normal flow it simply gets the height it needs at any width. -->
        <div class="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:gap-5 sm:p-6">
          <div v-if="organization.logoUrl" class="h-16 w-16 sm:h-20 sm:w-20 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <img :src="mediaUrl(organization.logoUrl)" :alt="organization.name" class="h-full w-full object-contain p-1" />
          </div>
          <div v-else class="flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-gray-100 text-2xl font-bold text-gray-900">
            {{ organizationInitial }}
          </div>
          <div class="min-w-0 flex-1">
            <h1 class="flex flex-wrap items-center gap-2 text-2xl font-bold text-gray-900 sm:text-3xl">
              {{ organization.name }}
              <SampleBadge v-if="organization.sample" />
              <VerifiedBadge :level="getVerificationLevel(organization)" size="md" />
            </h1>
            <p class="mt-1 text-sm text-gray-600">{{ locationText || 'Location not provided' }}</p>
            <div class="mt-3 flex flex-wrap items-center gap-2">
              <span class="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-[11px] uppercase tracking-wide text-gray-700">
                {{ orgTypeLabel }}
              </span>
              <span :class="statusBadgeClass" class="rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-wide">
                {{ organization.status || 'N/A' }}
              </span>
            </div>
            <div
              v-if="organization.type === 'SUPPLIER' && organization.supplierSubcategories?.length"
              class="mt-3 flex flex-wrap gap-2"
            >
              <span
                v-for="sc in organization.supplierSubcategories"
                :key="sc.id"
                class="inline-flex rounded-full border border-primary-200 bg-primary-50 px-2.5 py-1 text-xs font-medium text-primary-700"
              >
                {{ sc.name }}
              </span>
            </div>
            <div
              v-if="hasSocialLinks"
              class="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-200 pt-4"
            >
              <OrganizationSocialLinks
                compact
                :facebook-url="organization.facebookUrl"
                :instagram-url="organization.instagramUrl"
                :linkedin-url="organization.linkedinUrl"
                :twitter-url="organization.twitterUrl"
                :youtube-url="organization.youtubeUrl"
              />
            </div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3 border-t border-gray-200 bg-white p-3 sm:grid-cols-4 sm:p-4">
          <div class="rounded-2xl border border-primary-100 bg-primary-50 p-4">
            <p class="text-[11px] font-bold uppercase tracking-wider text-primary-700">Contact Channels</p>
            <p class="mt-1 text-2xl font-extrabold tracking-tight text-gray-900">{{ contactChannelsCount }}</p>
          </div>
          <div class="rounded-2xl border border-primary-100 bg-primary-50 p-4">
            <p class="text-[11px] font-bold uppercase tracking-wider text-primary-700">Phone Lines</p>
            <p class="mt-1 text-2xl font-extrabold tracking-tight text-gray-900">{{ organizationPhoneDisplay.length }}</p>
          </div>
          <div class="rounded-2xl border border-primary-100 bg-primary-50 p-4">
            <p class="text-[11px] font-bold uppercase tracking-wider text-primary-700">Media Items</p>
            <p class="mt-1 text-2xl font-extrabold tracking-tight text-gray-900">{{ galleryMedia.length }}</p>
          </div>
          <div class="rounded-2xl border border-primary-100 bg-primary-50 p-4">
            <p class="text-[11px] font-bold uppercase tracking-wider text-primary-700">Registered</p>
            <p class="mt-1 text-sm font-semibold text-gray-900">{{ createdAtDisplay || 'N/A' }}</p>
          </div>
        </div>
      </section>

      <section class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div class="space-y-6 lg:col-span-2">
          <div class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <h2 class="text-xl font-extrabold tracking-tight text-gray-900">Organization Profile</h2>
            <p v-if="organization.description" class="mt-4 whitespace-pre-line text-sm leading-relaxed text-gray-600">
              {{ organization.description }}
            </p>
            <p v-else class="mt-4 text-sm text-gray-500">
              No organization description available.
            </p>
          </div>

          <div class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <h2 class="text-xl font-extrabold tracking-tight text-gray-900">Business Information</h2>
            <dl class="mt-5 space-y-3">
              <div class="flex items-center justify-between gap-4 border-b border-gray-200 pb-3">
                <dt class="text-sm font-medium text-gray-500">{{ $t('admin.orgType') }}</dt>
                <dd class="text-sm font-semibold text-gray-900 text-right">{{ orgTypeLabel }}</dd>
              </div>
              <div
                v-if="organization.type === 'SUPPLIER'"
                class="flex flex-col gap-2 border-b border-gray-200 pb-3 sm:flex-row sm:items-start sm:justify-between"
              >
                <dt class="text-sm font-medium text-gray-500">{{ $t('marketplace.materialSpecialties') }}</dt>
                <dd class="text-sm text-gray-900 sm:text-right">
                  <template v-if="organization.supplierSubcategories?.length">
                    <span class="flex flex-wrap justify-end gap-1.5">
                      <span
                        v-for="sc in organization.supplierSubcategories"
                        :key="sc.id"
                        class="rounded-full border border-primary-200 bg-primary-50 px-2 py-0.5 text-xs text-primary-700"
                      >
                        {{ sc.name }}
                      </span>
                    </span>
                  </template>
                  <span v-else class="text-gray-500">—</span>
                </dd>
              </div>
              <div class="flex items-center justify-between gap-4 border-b border-gray-200 pb-3">
                <dt class="text-sm font-medium text-gray-500">Status</dt>
                <dd class="text-sm font-semibold text-gray-900 text-right">{{ organization.status || 'N/A' }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4 border-b border-gray-200 pb-3">
                <dt class="text-sm font-medium text-gray-500">{{ $t('admin.registrationNumber') }}</dt>
                <dd class="text-sm font-semibold text-gray-900 text-right">{{ organization.registrationNumber || 'N/A' }}</dd>
              </div>
              <div class="flex items-start justify-between gap-4 border-b border-gray-200 pb-3">
                <dt class="text-sm font-medium text-gray-500">{{ $t('admin.orgAddress') }}</dt>
                <dd class="text-sm font-semibold text-gray-900 text-right max-w-[65%]">{{ organization.address || 'N/A' }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4 border-b border-gray-200 pb-3">
                <dt class="text-sm font-medium text-gray-500">{{ $t('admin.orgCity') }}</dt>
                <dd class="text-sm font-semibold text-gray-900 text-right">{{ organization.city || 'N/A' }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4 border-b border-gray-200 pb-3">
                <dt class="text-sm font-medium text-gray-500">{{ $t('admin.orgCountry') }}</dt>
                <dd class="text-sm font-semibold text-gray-900 text-right">{{ organization.country || 'N/A' }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="text-sm font-medium text-gray-500">{{ $t('admin.orgWebsite') }}</dt>
                <dd class="text-sm font-semibold text-right">
                  <a
                    v-if="organization.website"
                    :href="websiteHref"
                    target="_blank"
                    rel="noopener"
                    class="text-gray-900 hover:text-primary-600 hover:underline"
                  >
                    {{ websiteDisplay }}
                  </a>
                  <span v-else class="text-gray-900">N/A</span>
                </dd>
              </div>
            </dl>
          </div>

          <!-- Location map: only when organization has coordinates -->
          <div class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <h2 class="text-xl font-extrabold tracking-tight text-gray-900 mb-4">{{ $t('building.locationMap') }}</h2>
            <OsmMap
              v-if="organization.latitude != null && organization.longitude != null"
              :latitude="organization.latitude"
              :longitude="organization.longitude"
              :marker-title="organization.name"
              height="320px"
              :zoom="14"
            />
            <a
              v-if="organization.latitude != null && organization.longitude != null"
              :href="googleMapsDirectionsUrl(organization.latitude, organization.longitude)"
              target="_blank"
              rel="noopener noreferrer"
              class="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 bg-primary-600 text-white hover:border-primary-300 hover:shadow-lg transition-colors text-sm font-medium"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
              {{ $t('common.openInGoogleMaps') || 'Open in Google Maps' }}
            </a>
            <div
              v-else
              class="bg-gray-100 rounded-xl overflow-hidden border border-gray-200 flex items-center justify-center"
              style="height: 280px;"
            >
              <p class="text-gray-500 px-4">{{ $t('property.locationNotAvailable') || 'Location not available' }}</p>
            </div>
          </div>

          <div class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <div class="flex items-center justify-between gap-3">
              <h2 class="text-xl font-extrabold tracking-tight text-gray-900">Media Gallery</h2>
              <p class="text-xs text-gray-500">{{ imageMedia.length }} images, {{ videoMedia.length }} videos</p>
            </div>
            <div v-if="galleryMedia.length" class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <button
                v-for="(item, index) in galleryMedia"
                :key="item.id || item.url || index"
                type="button"
                class="group hover-lift relative overflow-hidden rounded-xl border border-gray-200 bg-white"
                @click="openGallery(index)"
              >
                <img
                  v-if="!isVideoItem(item)"
                  :src="mediaUrl(item.url)"
                  :alt="organization.name"
                  class="h-24 w-full object-cover transition-transform duration-200 group-hover:scale-105"
                  loading="lazy"
                />
                <video
                  v-else
                  :src="mediaUrl(item.url)"
                  class="h-24 w-full object-cover transition-transform duration-200 group-hover:scale-105"
                  muted
                  playsinline
                  preload="none"
                />
                <span
                  :class="[
                    'absolute right-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-semibold bg-violet-950/60 text-white'
                  ]"
                >
                  {{ item.mediaKind || 'MEDIA' }}
                </span>
              </button>
            </div>
            <p v-else class="mt-4 text-sm text-gray-500">No media uploaded for this organization.</p>
          </div>
        </div>

        <div class="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <h2 class="text-xl font-extrabold tracking-tight text-gray-900">Contact Information</h2>
            <div class="mt-4 space-y-3 text-sm">
              <div v-if="organizationPhoneDisplay.length" class="rounded-lg border border-gray-200 bg-white p-3">
                <p class="text-xs uppercase tracking-wide text-gray-500">{{ $t('admin.orgPhone') }}</p>
                <div class="mt-2 space-y-1">
                  <a
                    v-for="(phone, index) in organizationPhoneDisplay"
                    :key="`${phone}-${index}`"
                    :href="`tel:${phone}`"
                    class="block text-gray-900 hover:text-primary-600 hover:underline"
                  >
                    {{ phone }}
                  </a>
                </div>
              </div>

              <div class="rounded-lg border border-gray-200 bg-white p-3">
                <p class="text-xs uppercase tracking-wide text-gray-500">{{ $t('admin.orgEmail') }}</p>
                <a
                  v-if="organization.email"
                  :href="`mailto:${organization.email}`"
                  class="mt-2 block text-gray-900 hover:text-primary-600 hover:underline break-all"
                >
                  {{ organization.email }}
                </a>
                <p v-else class="mt-2 text-gray-900">N/A</p>
              </div>

              <div class="rounded-lg border border-gray-200 bg-white p-3">
                <p class="text-xs uppercase tracking-wide text-gray-500">{{ $t('admin.orgWebsite') }}</p>
                <a
                  v-if="organization.website"
                  :href="websiteHref"
                  target="_blank"
                  rel="noopener"
                  class="mt-2 block text-gray-900 hover:text-primary-600 hover:underline break-all"
                >
                  {{ websiteDisplay }}
                </a>
                <p v-else class="mt-2 text-gray-900">N/A</p>
              </div>

              <div v-if="hasSocialLinks" class="rounded-lg border border-gray-200 bg-white p-3">
                <OrganizationSocialLinks
                  :facebook-url="organization.facebookUrl"
                  :instagram-url="organization.instagramUrl"
                  :linkedin-url="organization.linkedinUrl"
                  :twitter-url="organization.twitterUrl"
                  :youtube-url="organization.youtubeUrl"
                />
              </div>
            </div>
          </div>

          <div v-if="!adminView" id="enquire" class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <p class="text-xs font-semibold uppercase tracking-wide text-primary-600">{{ $t('enquiry.eyebrow') }}</p>
            <h2 class="mt-1 text-xl font-extrabold tracking-tight text-gray-900">{{ $t('enquiry.organizationTitle') }}</h2>
            <p class="mt-1 text-sm text-gray-500">{{ $t('enquiry.organizationSubtitle', { company: organization.name }) }}</p>
            <div class="mt-4">
              <ListingEnquiryForm
                :organization-id="organization.id"
                :subject-title="organization.name"
                :company-name="organization.name"
                source="organization-page"
              />
            </div>
          </div>

          <div
            v-if="showSponsorshipApplicationsSection"
            class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6"
          >
            <div class="flex items-start justify-between gap-3">
              <h2 class="text-xl font-extrabold tracking-tight text-gray-900">Sponsorship applications</h2>
              <router-link
                v-if="inPortal && authStore.isAdmin"
                to="/admin/sponsorships"
                class="shrink-0 text-xs font-medium text-gray-900 hover:text-primary-600 hover:underline"
              >
                Manage in admin
              </router-link>
            </div>
            <div v-if="loadingSponsorshipApplications" class="mt-4 flex items-center gap-2 text-sm text-gray-500">
              <span class="inline-block h-5 w-5 animate-spin rounded-full border-2 border-gray-200 border-t-transparent" />
              Loading…
            </div>
            <template v-else>
              <ul v-if="pendingSponsorshipApplications.length" class="mt-4 space-y-3">
                <li
                  v-for="app in pendingSponsorshipApplications"
                  :key="app.id"
                  class="rounded-lg border border-gray-200 bg-gray-50 p-3"
                >
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <p class="text-sm font-semibold text-gray-900">
                      {{ app.sponsorshipName || app.sponsorship?.name || 'Sponsorship package' }}
                    </p>
                    <span class="rounded-full border border-amber-200 bg-amber-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-700">
                      Pending
                    </span>
                  </div>
                  <p v-if="app.amount != null" class="mt-2 text-sm text-gray-600">
                    {{ formatSponsorshipAmount(app.amount) }}
                  </p>
                  <p v-if="app.createdAt" class="mt-1 text-xs text-gray-500">
                    Submitted {{ formatDate(app.createdAt) }}
                  </p>
                  <p v-if="app.notes" class="mt-2 text-xs text-gray-500 line-clamp-3 whitespace-pre-line">
                    {{ app.notes }}
                  </p>
                </li>
              </ul>
              <p v-else class="mt-4 text-sm text-gray-500">No pending sponsorship applications.</p>
            </template>
          </div>

          <div class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <h2 class="text-xl font-extrabold tracking-tight text-gray-900">Activity Log</h2>
            <div v-if="timelineEntries.length" class="mt-4 space-y-3">
              <div
                v-for="entry in timelineEntries"
                :key="entry.key"
                class="rounded-lg border border-gray-200 bg-white p-3"
              >
                <p class="text-xs uppercase tracking-wide text-gray-500">{{ entry.label }}</p>
                <p class="mt-1 text-sm font-semibold text-gray-900">{{ entry.value }}</p>
              </div>
            </div>
            <p v-else class="mt-4 text-sm text-gray-500">No activity logs available.</p>
          </div>
        </div>
      </section>

      <!-- Catalog: what this company offers, one tab per kind -->
      <section v-if="catalogTabs.length" id="catalog-section" class="mt-8" data-testid="org-catalog">
        <div class="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <div role="tablist" class="flex min-w-max gap-2 border-b border-gray-200">
            <button
              v-for="tab in catalogTabs"
              :key="tab.key"
              type="button"
              role="tab"
              :aria-selected="activeTab === tab.key"
              :data-testid="`catalog-tab-${tab.key}`"
              class="-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors"
              :class="activeTab === tab.key ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-800'"
              @click="pickTab(tab.key)"
            >
              {{ tab.label }}
              <span class="ml-1 rounded-full bg-gray-100 px-1.5 py-0.5 text-xs font-medium text-gray-600">{{ tab.count }}</span>
            </button>
          </div>
        </div>

        <div v-if="activeTab === 'properties'" id="properties-section" class="mt-6">
        <div v-if="loadingLinkedItems" class="flex items-center justify-center py-12">
            <div class="inline-block h-8 w-8 animate-spin rounded-full border-b-2 border-gray-200"></div>
          </div>
          
          <div v-else-if="linkedItems.length">
            <div class="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <ListingCard
                v-for="item in paginatedLinkedItems"
                :key="`${item.type}-${item.id}`"
                :item="item"
              />
            </div>

          <!-- Pagination -->
          <div v-if="linkedItemsTotalPages > 1" class="mt-8 flex justify-center">
            <nav class="flex space-x-2">
                <button
                  @click="changeLinkedItemsPage(linkedItemsPage - 1)"
                  :disabled="linkedItemsPage === 0"
                  class="px-4 py-2 rounded-md text-sm font-medium bg-primary-600 text-white hover:bg-primary-100 disabled:opacity-50 disabled:bg-primary-300 transition-colors"
                >
                  {{ $t('common.previous') || 'Previous' }}
                </button>
                <span class="px-4 py-2 text-sm text-gray-600">
                  {{ $t('common.page') || 'Page' }} {{ linkedItemsPage + 1 }} {{ $t('common.of') || 'of' }} {{ linkedItemsTotalPages }}
                </span>
                <button
                  @click="changeLinkedItemsPage(linkedItemsPage + 1)"
                  :disabled="linkedItemsPage >= linkedItemsTotalPages - 1"
                  class="px-4 py-2 rounded-md text-sm font-medium bg-primary-600 text-white hover:bg-primary-100 disabled:opacity-50 disabled:bg-primary-300 transition-colors"
                >
                  {{ $t('common.next') || 'Next' }}
                </button>
              </nav>
            </div>
          </div>
          
          <div v-else class="rounded-2xl border border-gray-200 bg-white p-8 text-center">
            <p class="text-gray-500">{{ t('property.noPropertiesOrBuildings') || 'No properties or buildings found.' }}</p>
          </div>
        </div>

        <div v-else-if="activeTab === 'products' || activeTab === 'services'" class="mt-6" data-testid="org-listings">
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <MarketListingCard v-for="l in visibleListings" :key="l.id" :listing="l" :compare="false" />
          </div>
          <div v-if="activeListings.length > visibleListings.length" class="mt-6 text-center">
            <router-link
              :to="`/marketplace/${activeTab}?organizationId=${organization.id}`"
              class="inline-flex rounded-lg border border-primary-200 bg-white px-4 py-2 text-sm font-semibold text-primary-700 hover:bg-primary-50"
            >
              {{ t('market.viewAll') }} ({{ activeListings.length }})
            </router-link>
          </div>
        </div>

        <div v-else-if="activeTab === 'tenders'" class="mt-6" data-testid="org-tenders">
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <TenderCard v-for="tender in orgTenders" :key="tender.id" :tender="tender" :to="`/marketplace/tenders/${tender.reference}`" />
          </div>
        </div>
      </section>
      <section class="mt-8">
        <ReviewSection 
          v-if="organization"
          target-type="organization" 
          :target-id="organization.id" 
          :average-rating="organization.averageRating" 
          :review-count="organization.reviewCount" 
          @review-added="loadOrganization" 
        />
      </section>

    <!-- Gallery Modal -->
    <div
      v-if="showGalleryModal && galleryMedia.length > 0"
      class="fixed inset-0 bg-violet-950/95 flex items-center justify-center z-50"
      @click.self="showGalleryModal = false"
    >
      <button
        @click="showGalleryModal = false"
        class="absolute top-4 right-4 text-gray-900 hover:text-primary-400 z-10"
      >
        <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
        </svg>
      </button>

      <div class="w-full h-full flex flex-col">
        <!-- Main Image -->
        <div class="flex-1 flex items-center justify-center p-4">
          <img
            v-if="!isVideoItem(galleryMedia[galleryIndex])"
            :src="mediaUrl(galleryMedia[galleryIndex]?.url)"
            :alt="`${organization?.name} - Image ${galleryIndex + 1}`"
            class="max-w-full max-h-full object-contain"
          />
          <video
            v-else
            :src="mediaUrl(galleryMedia[galleryIndex]?.url)"
            class="max-w-full max-h-full object-contain"
            controls
            autoplay
            muted
            playsinline
            preload="metadata"
          />
        </div>

        <!-- Navigation -->
        <div class="flex items-center justify-between p-4 bg-violet-950/50">
          <button
            @click="previousGalleryImage"
            class="text-gray-900 hover:text-gray-600 p-2"
          >
            <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
            </svg>
          </button>

          <div class="flex-1 text-center text-gray-900">
            <p class="text-sm font-medium">{{ galleryIndex + 1 }} / {{ galleryMedia.length }}</p>
            <p class="text-xs text-gray-500 mt-1">{{ organization?.name }}</p>
          </div>

          <button
            @click="nextGalleryImage"
            class="text-gray-900 hover:text-gray-600 p-2"
          >
            <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
            </svg>
          </button>
        </div>

        <!-- Thumbnail Strip -->
        <div class="p-4 bg-violet-950/50 overflow-x-auto">
          <div class="flex gap-2 justify-center">
            <button
              v-for="(item, index) in galleryMedia"
              :key="index"
              @click="galleryIndex = index"
              :class="[
                'flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all',
                galleryIndex === index ? 'border-white' : 'border-transparent opacity-50 hover:opacity-75'
              ]"
            >
              <img
                v-if="!isVideoItem(item)"
                :src="mediaUrl(item.url)"
                :alt="`Thumbnail ${index + 1}`"
                class="w-full h-full object-cover"
              />
              <video
                v-else
                :src="mediaUrl(item.url)"
                class="w-full h-full object-cover"
                muted
                playsinline
                preload="none"
              />
            </button>
          </div>
        </div>
      </div>
    </div>
    </div> <!-- Closes the organization block -->

    <div v-else class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div class="rounded-xl border border-gray-200 bg-white p-6 text-center">
        <p class="text-gray-500">Organization not found.</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import SampleBadge from '@/shared/components/SampleBadge.vue'
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAdminView, useInPortal } from '@/shared/composables/useInPortal'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/features/auth'
import api, { mediaUrl } from '@/shared/api/client'
import ListingEnquiryForm from '@/features/enquiry/components/ListingEnquiryForm.vue'
import MarketListingCard from '@/features/market/components/MarketListingCard.vue'
import TenderCard from '@/features/market/components/TenderCard.vue'
import { tenderApi } from '@/features/market/api/tender.api'
import { marketApi } from '@/features/market/api/market.api'
import {
  truncateMetaDescription,
  getPublicSiteUrl,
  setJsonLdById,
  removeJsonLdById,
  applyNoindexRobots,
  setBreadcrumbJsonLd,
  buildAggregateRating
} from '@/utils/seo'
import { useDynamicSeo } from '@/shared/composables/useDynamicSeo'
import { useMediaWarmup } from '@/shared/composables/useMediaWarmup'
import { formatOrganizationPhones, formatPrice as formatCurrencyPrice, getVerificationLevel } from '@/shared/utils'
import ReviewSection from '@/shared/components/ReviewSection.vue'
import Breadcrumbs from '@/shared/components/Breadcrumbs.vue'
import { VerifiedBadge, OsmMap, ListingCard } from '@/shared/components'
import OrganizationSocialLinks from '@/shared/components/OrganizationSocialLinks.vue'
import {
  isPremierListingTier,
  isGoldListingTier,
  listingSortTierRank
} from '@/shared/utils/sponsorshipTier'

const route = useRoute()
const inPortal = useInPortal()
// An admin reading the record in the admin portal: no enquiry, order, bid, contact or review form.
const adminView = useAdminView()
const router = useRouter()
const { t } = useI18n()
const authStore = useAuthStore()

const ORG_JSON_LD_ID = 'dynamic-organization-jsonld'
const breadcrumbs = ref([])

const organization = ref(null)
const orgListings = ref([])
const orgTenders = ref([])
const activeTab = ref('')
const CATALOG_PREVIEW = 6
const loading = ref(true)
const error = ref(null)
const currentMediaIndex = ref(0)
const showGalleryModal = ref(false)
const galleryIndex = ref(0)

const seoOptions = ref({})
useDynamicSeo(seoOptions)

const linkedItems = ref([])
const loadingLinkedItems = ref(false)

const sponsorshipApplications = ref([])
const loadingSponsorshipApplications = ref(false)
/** True when this user is allowed to see sponsorship apps for this org (admin or same-org realtor). */
const showSponsorshipApplicationsSection = ref(false)

const pendingSponsorshipApplications = computed(() =>
  sponsorshipApplications.value.filter((app) => String(app?.status || '').toUpperCase() === 'PENDING')
)

const linkedItemsPage = ref(0)
const linkedItemsPageSize = 9

const paginatedLinkedItems = computed(() => {
  const start = linkedItemsPage.value * linkedItemsPageSize
  const end = start + linkedItemsPageSize
  return linkedItems.value.slice(start, end)
})

const linkedItemsTotalPages = computed(() => {
  return Math.ceil(linkedItems.value.length / linkedItemsPageSize)
})

const productListings = computed(() => orgListings.value.filter((l) => l.kind === 'PRODUCT'))
const serviceListings = computed(() => orgListings.value.filter((l) => l.kind === 'SERVICE'))
const activeListings = computed(() => (activeTab.value === 'services' ? serviceListings.value : productListings.value))
const visibleListings = computed(() => activeListings.value.slice(0, CATALOG_PREVIEW))

/** Tabs the profile shows: properties for developers always, the rest only when non-empty. */
const catalogTabs = computed(() => {
  const tabs = []
  if (organization.value?.type === 'REAL_ESTATE_COMPANY') tabs.push({ key: 'properties', label: t('organization.tabs.properties'), count: linkedItems.value.length })
  if (productListings.value.length) tabs.push({ key: 'products', label: t('organization.tabs.products'), count: productListings.value.length })
  if (serviceListings.value.length) tabs.push({ key: 'services', label: t('organization.tabs.services'), count: serviceListings.value.length })
  if (orgTenders.value.length) tabs.push({ key: 'tenders', label: t('organization.tabs.tenders'), count: orgTenders.value.length })
  return tabs
})

/** Set once the visitor picks a tab; until then the page follows whatever content arrives first. */
const tabPicked = ref(false)
function pickTab(key) {
  tabPicked.value = true
  activeTab.value = key
}

watch(catalogTabs, (tabs) => {
  if (!tabs.length) { activeTab.value = ''; tabPicked.value = false; return }
  if (tabPicked.value && tabs.some((x) => x.key === activeTab.value)) return
  // Land on the first tab that has something to show; an empty Properties tab is a last resort.
  activeTab.value = (tabs.find((x) => x.count > 0) || tabs[0]).key
}, { immediate: true })

const changeLinkedItemsPage = (page) => {
  if (page >= 0 && page < linkedItemsTotalPages.value) {
    linkedItemsPage.value = page
    const section = document.getElementById('properties-section')
    if (section) {
      section.scrollIntoView({ behavior: 'smooth' })
    }
  }
}

const typeToLabelKey = {
  REAL_ESTATE_COMPANY: 'nav.marketplaceRealEstate',
  BANK: 'nav.marketplaceBanks',
  INSURANCE: 'nav.marketplaceInsurance',
  CONTRACTOR: 'nav.marketplaceContractors',
  CONSULTANT_ARCHITECT: 'nav.marketplaceConsultantsArchitects',
  SUPPLIER: 'nav.marketplaceSuppliers',
  FINISHING_CONTRACTOR: 'nav.marketplaceFinishingWork',
  MEDIA_COMPANY: 'admin.typeMediaCompany',
  DEVELOPER: 'admin.typeDeveloper'
}

// The marketplace directory each org type belongs to. Media companies and
// developers have no directory of their own — see the breadcrumb below, which
// falls back to a generic crumb rather than pointing their type label at a
// listing page that does not list them.
const typeToMarketplacePath = {
  REAL_ESTATE_COMPANY: '/directory/developers',
  BANK: '/directory/banks',
  INSURANCE: '/directory/insurance',
  CONTRACTOR: '/directory/contractors',
  CONSULTANT_ARCHITECT: '/directory/consultants-and-architects',
  SUPPLIER: '/directory/suppliers',
  FINISHING_CONTRACTOR: '/directory/finishing-work',
  MEDIA_COMPANY: '/directory/media'
}

const orgTypeLabel = computed(() => {
  const type = organization.value?.type
  if (!type) return 'N/A'
  const key = typeToLabelKey[type] || ''
  return key ? t(key) : type
})

const organizationInitial = computed(() => (organization.value?.name || 'O').charAt(0).toUpperCase())

const organizationPhoneDisplay = computed(() => formatOrganizationPhones(organization.value || {}))

const locationText = computed(() => {
  const org = organization.value || {}
  const cityCountry = [org.city, org.country].filter(Boolean).join(', ')
  if (cityCountry) return cityCountry
  return org.address || ''
})

const galleryMedia = computed(() => {
  const org = organization.value || {}
  const items = []
  const seen = new Set()

  const mediaList = Array.isArray(org.media) ? org.media : []
  mediaList.forEach((item) => {
    if (!item?.url || seen.has(item.url)) return
    if (item.mediaKind === 'LOGO') return
    items.push({
      id: item.id || item.url,
      url: item.url,
      mediaKind: item.mediaKind || 'MEDIA'
    })
    seen.add(item.url)
  })

  return items
})

const organizationMediaUrlsForWarmup = computed(() => {
  const org = organization.value
  if (!org) return []
  const urls = []
  if (org.logoUrl) urls.push(org.logoUrl)
  galleryMedia.value.forEach((item) => {
    if (item?.url) urls.push(item.url)
  })
  return urls
})

useMediaWarmup(organizationMediaUrlsForWarmup)

const isVideoItem = (item) => {
  const kind = String(item?.mediaKind || '').toUpperCase()
  if (kind === 'VIDEO') return true
  return /\.((mp4)|(mov)|(avi)|(webm)|(mkv))($|\?)/i.test(String(item?.url || ''))
}

const currentMedia = computed(() => {
  if (!galleryMedia.value.length) return null
  return galleryMedia.value[currentMediaIndex.value] || galleryMedia.value[0]
})

const currentMediaIsVideo = computed(() => isVideoItem(currentMedia.value))
const currentMediaUrl = computed(() => (currentMedia.value?.url ? mediaUrl(currentMedia.value.url) : ''))

const imageMedia = computed(() => galleryMedia.value.filter((item) => !isVideoItem(item)))
const videoMedia = computed(() => galleryMedia.value.filter((item) => isVideoItem(item)))

const websiteHref = computed(() => {
  const website = String(organization.value?.website || '').trim()
  if (!website) return ''
  if (/^https?:\/\//i.test(website)) return website
  return `https://${website}`
})

const websiteDisplay = computed(() => {
  const website = String(organization.value?.website || '').trim()
  if (!website) return ''
  return website.replace(/^https?:\/\//i, '').replace(/\/$/, '')
})

const hasSocialLinks = computed(() => {
  const o = organization.value || {}
  return ['facebookUrl', 'instagramUrl', 'linkedinUrl', 'twitterUrl', 'youtubeUrl'].some(
    (k) => String(o[k] || '').trim()
  )
})

const contactChannelsCount = computed(() => {
  let count = 0
  if (organizationPhoneDisplay.value.length) count += 1
  if (organization.value?.email) count += 1
  if (organization.value?.website) count += 1
  const o = organization.value || {}
  ;['facebookUrl', 'instagramUrl', 'linkedinUrl', 'twitterUrl', 'youtubeUrl'].forEach((k) => {
    if (String(o[k] || '').trim()) count += 1
  })
  return count
})

const createdAtDisplay = computed(() => formatDate(organization.value?.createdAt))

const timelineEntries = computed(() => {
  const org = organization.value || {}
  const candidates = [
    { key: 'createdAt', label: 'Created', value: org.createdAt },
    { key: 'updatedAt', label: 'Last Updated', value: org.updatedAt },
    { key: 'approvedAt', label: 'Approved', value: org.approvedAt },
    { key: 'rejectedAt', label: 'Rejected', value: org.rejectedAt },
    { key: 'suspendedAt', label: 'Suspended', value: org.suspendedAt }
  ]
  return candidates
    .filter((entry) => entry.value)
    .map((entry) => ({
      key: entry.key,
      label: entry.label,
      value: formatDate(entry.value)
    }))
})

const statusBadgeClass = computed(() => {
  const status = String(organization.value?.status || '').toUpperCase()
  // Opaque fills: the 30% tints these replaced were designed for a dark canvas and
  // washed out to under 3:1 once the page went light.
  if (status === 'APPROVED') return 'border-green-400/60 bg-green-700 text-white'
  if (status === 'PENDING' || status === 'PENDING_APPROVAL') return 'border-amber-300/60 bg-amber-700 text-white'
  if (status === 'SUSPENDED') return 'border-orange-300/60 bg-orange-800 text-white'
  if (!status) return 'border-white/40 bg-gray-800 text-white'
  return 'border-red-300/60 bg-red-700 text-white'
})

function goBack() {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push('/marketplace/banks')
  }
}

function previousMedia() {
  if (!galleryMedia.value.length) return
  currentMediaIndex.value = (currentMediaIndex.value - 1 + galleryMedia.value.length) % galleryMedia.value.length
}

function nextMedia() {
  if (!galleryMedia.value.length) return
  currentMediaIndex.value = (currentMediaIndex.value + 1) % galleryMedia.value.length
}

const openGallery = (index) => {
  galleryIndex.value = index
  showGalleryModal.value = true
}

const nextGalleryImage = () => {
  if (galleryMedia.value && galleryMedia.value.length > 0) {
    galleryIndex.value = (galleryIndex.value + 1) % galleryMedia.value.length
  }
}

const previousGalleryImage = () => {
  if (galleryMedia.value && galleryMedia.value.length > 0) {
    galleryIndex.value = galleryIndex.value === 0 
      ? galleryMedia.value.length - 1 
      : galleryIndex.value - 1
  }
}

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString()
}

const googleMapsDirectionsUrl = (lat, lng) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`

const formatPrice = (price, currency = 'ETB') => {
  return formatCurrencyPrice(price, currency || 'ETB')
}

function formatSponsorshipAmount(amount) {
  if (amount == null || amount === '') return ''
  const n = typeof amount === 'number' ? amount : Number(amount)
  if (!Number.isFinite(n)) return String(amount)
  return formatPrice(n, 'ETB')
}

async function loadSponsorshipApplications(orgId) {
  showSponsorshipApplicationsSection.value = false
  sponsorshipApplications.value = []

  // The company's sponsorship applications are management information: shown in the admin
  // portal and the workspace only, never on the public page.
  if (!orgId || !authStore.isAuthenticated || !inPortal) {
    return
  }

  loadingSponsorshipApplications.value = true
  try {
    if (authStore.isAdmin) {
      const res = await api.get('/sponsorships/applications', {
        params: { organizationId: orgId }
      })
      sponsorshipApplications.value = Array.isArray(res.data) ? res.data : []
      showSponsorshipApplicationsSection.value = true
      return
    }

    if (authStore.hasRole('REALTOR')) {
      let myOrgId = null
      try {
        const agentRes = await api.get('/real-estate-agents/me')
        myOrgId = agentRes.data?.organizationId || agentRes.data?.organization?.id
      } catch (e) {
        if (e.response?.status === 404) {
          try {
            const orgRes = await api.get('/organizations/my-company')
            myOrgId = orgRes.data?.id
          } catch {
            /* not linked to a company */
          }
        }
      }

      if (myOrgId && String(myOrgId) === String(orgId)) {
        const res = await api.get('/sponsorships/applications/my-organization')
        sponsorshipApplications.value = Array.isArray(res.data) ? res.data : []
        showSponsorshipApplicationsSection.value = true
      }
    }
  } catch (err) {
    console.warn('Failed to load sponsorship applications:', err)
    showSponsorshipApplicationsSection.value = false
    sponsorshipApplications.value = []
  } finally {
    loadingSponsorshipApplications.value = false
  }
}

const loadLinkedItems = async () => {
  if (!organization.value || organization.value.type !== 'REAL_ESTATE_COMPANY') {
    linkedItems.value = []
    return
  }
  
  loadingLinkedItems.value = true
  try {
    const orgId = organization.value.id
    const [propertiesRes, buildingsRes] = await Promise.all([
      api.get(`/properties/organization/${orgId}/list`).catch((e) => {
        console.warn('Failed to fetch properties', e)
        return { data: [] }
      }),
      api.get(`/buildings/organization/${orgId}/list`).catch((e) => {
        console.warn('Failed to fetch buildings', e)
        return { data: [] }
      })
    ])
    
    const properties = Array.isArray(propertiesRes.data) ? propertiesRes.data : []
    const buildings = Array.isArray(buildingsRes.data) ? buildingsRes.data : []
    
    const combined = [
      ...properties.map(p => ({ ...p, type: 'property' })),
      ...buildings.map(b => ({ ...b, type: 'building', title: b.name }))
    ]
    
    // Sort by sponsorship then by creation date
    combined.sort((a, b) => {
      const aPriority = a.isSponsored ? listingSortTierRank(a.sponsorshipType) : 100
      const bPriority = b.isSponsored ? listingSortTierRank(b.sponsorshipType) : 100

      if (aPriority !== bPriority) {
        return aPriority - bPriority
      }
      
      const aDate = new Date(a.createdAt || 0)
      const bDate = new Date(b.createdAt || 0)
      return bDate - aDate
    })
    
    linkedItems.value = combined
    linkedItemsPage.value = 0
  } catch (err) {
    console.error('Failed to load linked items:', err)
    linkedItems.value = []
  } finally {
    loadingLinkedItems.value = false
  }
}

function syncOrganizationSeo() {
  const org = organization.value
  if (!org) return
  const title = `${org.name} | Ethio Build Connect`
  const loc = locationText.value || ''
  const description = truncateMetaDescription(
    org.description?.trim() ||
      `${orgTypeLabel.value}${loc ? ` in ${loc}` : ''} on Ethio Build Connect.`
  )
  const img = imageMedia.value[0]?.url || org.logoUrl
  seoOptions.value = {
    title,
    description,
    imageUrl: img,
    pagePath: `/organizations/${org.id}`
  }
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: org.name,
    url: `${getPublicSiteUrl()}/organizations/${org.id}`
  }
  if (org.description) {
    ld.description = org.description
  }
  if (org.city || org.country || org.address) {
    ld.address = {
      '@type': 'PostalAddress',
      streetAddress: org.address || undefined,
      addressLocality: org.city || undefined,
      addressCountry: org.country || undefined
    }
  }
  // Stars in search results, from the same totals ReviewSection renders below.
  const rating = buildAggregateRating(org.averageRating, org.reviewCount)
  if (rating) {
    ld.aggregateRating = rating
  }
  setJsonLdById(ORG_JSON_LD_ID, ld)

  const directoryPath = typeToMarketplacePath[org.type]
  breadcrumbs.value = [
    { name: t('nav.home'), path: '/' },
    directoryPath
      ? { name: orgTypeLabel.value, path: directoryPath }
      : { name: t('nav.marketplace'), path: '/marketplace/real-estate' },
    { name: org.name }
  ]
  setBreadcrumbJsonLd(breadcrumbs.value)
}

async function loadOrganization() {
  const id = route.params.id
  if (!id) {
    loading.value = false
    organization.value = null
    removeJsonLdById(ORG_JSON_LD_ID)
    return
  }
  loading.value = true
  error.value = null
  currentMediaIndex.value = 0
  try {
    const res = await api.get(`/organizations/${id}`)
    organization.value = res.data
    marketApi.byOrganization(res.data.id).then((rows) => (orgListings.value = rows)).catch(() => (orgListings.value = []))
    tenderApi.board({ organizationId: res.data.id, status: 'OPEN', size: 12 }).then((p) => (orgTenders.value = p.content || [])).catch(() => (orgTenders.value = []))

    await loadSponsorshipApplications(organization.value?.id)

    if (organization.value?.type === 'REAL_ESTATE_COMPANY') {
      loadLinkedItems()
    }
    await nextTick()
    syncOrganizationSeo()
  } catch (e) {
    error.value = e.response?.data?.message || e.message || 'Failed to load organization'
    organization.value = null
    removeJsonLdById(ORG_JSON_LD_ID)
    // A record that no longer exists still renders at HTTP 200 (the SPA has no way to
    // send a 404), so without this the error page is served to Google as indexable
    // content — a soft 404. Two deleted organizations were sitting in Search
    // Console's "Crawled - currently not indexed" for exactly this reason.
    applyNoindexRobots()
  } finally {
    loading.value = false
  }
}

watch(galleryMedia, (items) => {
  if (!items.length) {
    currentMediaIndex.value = 0
    return
  }
  if (currentMediaIndex.value > items.length - 1) {
    currentMediaIndex.value = 0
  }
})

onMounted(loadOrganization)
watch(() => route.params.id, () => {
  removeJsonLdById(ORG_JSON_LD_ID)
  loadOrganization()
})

onUnmounted(() => {
  removeJsonLdById(ORG_JSON_LD_ID)
})
</script>
