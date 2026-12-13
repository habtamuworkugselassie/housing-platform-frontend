<template>
  <div class="property-details-page min-h-screen bg-violet-50 pb-14">
    <!-- Loading State -->
    <div v-if="loading" class="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-12">
      <div class="text-center">
        <div class="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-gray-200"></div>
        <p class="mt-4 text-gray-500">{{ $t('property.loadingDetails') }}</p>
      </div>
    </div>

    <!-- Property Not Found -->
    <div v-else-if="!property" class="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-12">
      <div class="text-center py-12">
        <p class="text-gray-500 mb-4">{{ $t('property.notFound') }}</p>
        <router-link to="/properties" class="inline-block text-gray-900 hover:text-primary-400 font-medium">
          ← Back to Properties
        </router-link>
      </div>
    </div>

    <!-- Property Content -->
    <div v-else class="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-6 sm:py-8">
      <Breadcrumbs :crumbs="breadcrumbs" />

      <!-- Back -->
      <button
        @click="router.back()"
        class="mb-4 -ms-2 inline-flex items-center gap-2 rounded-md px-2 py-2.5 text-sm font-medium text-gray-600 hover:text-primary-600 transition-colors"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        Back
      </button>

      <!-- Title row -->
      <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div class="min-w-0">
          <div class="mb-2 flex items-center gap-1.5 text-sm text-gray-500">
            <svg class="h-4 w-4 shrink-0 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span class="truncate">{{ property.address }}, {{ property.city }}{{ property.country ? `, ${property.country}` : '' }}</span>
          </div>
          <h1 class="flex flex-wrap items-center gap-2.5 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl lg:text-4xl">
            {{ property.title }}
            <VerifiedBadge :level="getVerificationLevel(property)" size="md" />
          </h1>
        </div>
        <div class="flex shrink-0 items-center gap-2">
          <span
            :class="{
              'bg-green-100 text-green-700 border-green-200': property.status === 'AVAILABLE',
              'bg-primary-100 text-primary-700 border-primary-200': property.status === 'RESERVED',
              'bg-gray-100 text-gray-700 border-gray-200': property.status === 'SOLD'
            }"
            class="rounded-full border px-3 py-1.5 text-xs font-semibold uppercase tracking-wide"
          >
            {{ property.status }}
          </span>
          <button
            v-if="!adminView"
            @click="toggleFavorite"
            :class="['flex h-9 w-9 items-center justify-center rounded-full border transition-colors', isFavorite ? 'border-red-200 bg-red-50' : 'border-gray-200 bg-white hover:border-primary-300']"
            :aria-label="isFavorite ? 'Remove from favorites' : 'Add to favorites'"
          >
            <svg :class="['h-4 w-4', isFavorite ? 'fill-current text-red-600' : 'text-gray-500']" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </button>
        </div>
      </div>

      <!-- Hero gallery -->
      <div class="mb-8">
        <div v-if="property.images && property.images.length" class="grid grid-cols-1 gap-2 sm:gap-3 lg:grid-cols-4">
          <div class="group relative overflow-hidden rounded-2xl bg-gray-100 lg:col-span-3">
            <div class="aspect-[16/10] w-full">
              <img
                :src="mediaUrl(property.images[currentImageIndex]?.imageUrl)"
                :alt="property.title"
                class="h-full w-full object-cover transition duration-300"
              />
            </div>
            <button
              v-if="property.images.length > 1"
              @click="previousImage"
              class="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-gray-900 shadow-md transition hover:bg-white"
              aria-label="Previous image"
            >
              <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" /></svg>
            </button>
            <button
              v-if="property.images.length > 1"
              @click="nextImage"
              class="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-gray-900 shadow-md transition hover:bg-white"
              aria-label="Next image"
            >
              <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" /></svg>
            </button>
            <span class="absolute bottom-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
              {{ currentImageIndex + 1 }} / {{ property.images.length }}
            </span>
            <button
              @click="showGalleryModal = true"
              class="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-white/90 px-3 py-1.5 text-xs font-semibold text-gray-900 shadow-md transition hover:bg-white"
            >
              <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
              View all photos
            </button>
          </div>
          <div v-if="property.images.length > 1" class="hidden grid-rows-3 gap-3 lg:grid">
            <button
              v-for="(image, index) in property.images.slice(1, 4)"
              :key="index"
              @click="currentImageIndex = index + 1"
              class="group relative overflow-hidden rounded-xl bg-gray-100 ring-2 ring-transparent transition hover:ring-primary-300"
            >
              <img :src="mediaUrl(image.imageUrl)" :alt="`${property.title} photo ${index + 2}`" class="h-full w-full object-cover" />
              <div
                v-if="index === 2 && property.images.length > 4"
                @click.stop="showGalleryModal = true"
                class="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-semibold text-white"
              >
                +{{ property.images.length - 4 }} more
              </div>
            </button>
          </div>
        </div>
        <div v-else class="flex aspect-[16/9] items-center justify-center rounded-2xl border border-gray-200 bg-gray-100">
          <svg class="h-16 w-16 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
      </div>

      <!-- Two columns -->
      <div class="flex flex-col gap-6 lg:grid lg:grid-cols-3 lg:gap-8">
        <!-- Main -->
        <div class="order-2 min-w-0 space-y-6 lg:order-none lg:col-span-2 lg:space-y-8">
          <!-- Key facts -->
          <div class="grid grid-cols-2 divide-x divide-y divide-gray-200 overflow-hidden rounded-2xl border border-gray-200 bg-white sm:grid-cols-4 sm:divide-y-0">
            <div v-if="property.bedrooms" class="flex flex-col items-center gap-1 p-4 sm:p-5">
              <svg class="h-6 w-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
              <p class="text-lg font-bold text-gray-900">{{ property.bedrooms }}</p>
              <p class="text-xs text-gray-500">{{ $t('property.bedrooms') }}</p>
            </div>
            <div v-if="property.bathrooms" class="flex flex-col items-center gap-1 p-4 sm:p-5">
              <svg class="h-6 w-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" /></svg>
              <p class="text-lg font-bold text-gray-900">{{ property.bathrooms }}</p>
              <p class="text-xs text-gray-500">{{ $t('property.bathrooms') }}</p>
            </div>
            <div v-if="property.area" class="flex flex-col items-center gap-1 p-4 sm:p-5">
              <svg class="h-6 w-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
              <p class="text-lg font-bold text-gray-900">{{ property.area }}<span class="text-sm font-medium text-gray-500"> {{ $t('property.areaUnit') || 'm²' }}</span></p>
              <p class="text-xs text-gray-500">{{ $t('property.sqMeters') }}</p>
            </div>
            <div v-if="property.floorNumber" class="flex flex-col items-center gap-1 p-4 sm:p-5">
              <svg class="h-6 w-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
              <p class="text-lg font-bold text-gray-900">{{ property.floorNumber }}{{ property.totalFloors ? `/${property.totalFloors}` : '' }}</p>
              <p class="text-xs text-gray-500">{{ $t('property.floor') }}</p>
            </div>
          </div>

          <!-- Overview -->
          <section v-if="property.description" class="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
            <h2 class="mb-3 text-xl font-extrabold tracking-tight text-gray-900">{{ $t('property.description') }}</h2>
            <p class="whitespace-pre-line leading-relaxed text-gray-600">{{ property.description }}</p>
          </section>

          <!-- Details -->
          <section class="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
            <h2 class="mb-5 text-xl font-extrabold tracking-tight text-gray-900">{{ $t('property.propertyDetails') }}</h2>
            <dl class="grid grid-cols-1 gap-x-10 sm:grid-cols-2">
              <div class="flex items-center justify-between gap-4 border-b border-gray-100 py-3">
                <dt class="text-sm text-gray-500">{{ $t('property.type') }}</dt>
                <dd class="text-sm font-semibold text-gray-900">{{ property.type || $t('property.na') }}</dd>
              </div>
              <div class="flex items-center justify-between gap-4 border-b border-gray-100 py-3">
                <dt class="text-sm text-gray-500">{{ $t('property.category') }}</dt>
                <dd>
                  <span :class="{ 'bg-blue-100 text-blue-700': property.category === 'FOR_SALE', 'bg-green-100 text-green-700': property.category === 'FOR_RENTAL' }" class="rounded-full px-2.5 py-0.5 text-xs font-semibold">
                    {{ property.category === 'FOR_SALE' ? $t('common.forSale') : $t('common.forRental') }}
                  </span>
                </dd>
              </div>
              <div v-if="property.constructionStatus" class="flex items-center justify-between gap-4 border-b border-gray-100 py-3">
                <dt class="text-sm text-gray-500">{{ $t('property.construction') }}</dt>
                <dd class="text-sm font-semibold text-gray-900">{{ property.constructionStatus }}</dd>
              </div>
              <div v-if="property.isFullyFurnished" class="flex items-center justify-between gap-4 border-b border-gray-100 py-3">
                <dt class="text-sm text-gray-500">{{ $t('property.furnished') }}</dt>
                <dd><span class="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-semibold text-purple-700">{{ $t('common.fullyFurnished') }}</span></dd>
              </div>
              <div v-if="property.state" class="flex items-center justify-between gap-4 border-b border-gray-100 py-3">
                <dt class="text-sm text-gray-500">{{ $t('property.state') }}</dt>
                <dd class="text-sm font-semibold text-gray-900">{{ property.state }}</dd>
              </div>
              <div v-if="property.zipCode" class="flex items-center justify-between gap-4 border-b border-gray-100 py-3">
                <dt class="text-sm text-gray-500">{{ $t('property.zipCode') }}</dt>
                <dd class="text-sm font-semibold text-gray-900">{{ property.zipCode }}</dd>
              </div>
            </dl>
            <div v-if="property.constructionPercentage !== null && property.constructionPercentage !== undefined" class="mt-6">
              <div class="mb-1.5 flex items-center justify-between text-sm">
                <span class="text-gray-500">{{ $t('property.progress') }}</span>
                <span class="font-semibold text-gray-900">{{ property.constructionPercentage }}%</span>
              </div>
              <div class="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                <div class="h-2 rounded-full bg-primary-500 transition-all" :style="{ width: property.constructionPercentage + '%' }"></div>
              </div>
            </div>
          </section>

          <!-- Location -->
          <section class="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
            <h2 class="mb-5 text-xl font-extrabold tracking-tight text-gray-900">{{ $t('property.locationMap') }}</h2>
            <div class="overflow-hidden rounded-xl border border-gray-200">
              <OsmMap
                v-if="property.latitude != null && property.longitude != null"
                :latitude="property.latitude"
                :longitude="property.longitude"
                :marker-title="property.title"
                height="380px"
                :zoom="15"
              />
              <div v-else class="flex items-center justify-center bg-gray-100" style="height: 380px;">
                <p class="px-4 text-gray-500">{{ $t('property.locationNotAvailable') || 'Location not available' }}</p>
              </div>
            </div>
            <a
              v-if="property.latitude != null && property.longitude != null"
              :href="googleMapsDirectionsUrl(property.latitude, property.longitude)"
              target="_blank"
              rel="noopener noreferrer"
              class="mt-4 inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:border-primary-400 hover:bg-primary-50"
            >
              <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              {{ $t('common.openInGoogleMaps') || 'Open in Google Maps' }}
            </a>
          </section>

          <!-- Financing -->
          <section v-if="financingOffers.length" class="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
            <h2 class="mb-5 text-xl font-extrabold tracking-tight text-gray-900">{{ $t('property.financingOptions') }}</h2>
            <div class="space-y-4">
              <div v-for="offer in financingOffers" :key="offer.id" class="hover-lift rounded-2xl border border-gray-200 bg-gray-50 p-5 hover:border-primary-300">
                <div class="mb-2 flex flex-wrap items-center gap-3">
                  <h4 class="text-base font-bold text-gray-900">{{ offer.creditProductName || 'Financing Offer' }}</h4>
                  <span class="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700">{{ $t('banking.active') }}</span>
                </div>
                <p v-if="offer.creditProductDescription" class="mb-3 text-sm text-gray-600">{{ offer.creditProductDescription }}</p>
                <div v-if="offer.maxLoanToValueRatio" class="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2">
                  <span class="text-xs font-medium text-gray-500">{{ $t('loan.ltvRatio') }}</span>
                  <span class="text-sm font-bold text-gray-900">{{ (offer.maxLoanToValueRatio * 100).toFixed(0) }}%</span>
                </div>
                <div v-if="offer.specialTerms" class="mt-3 rounded-lg border border-gray-200 bg-white p-3">
                  <p class="mb-1 text-xs font-semibold text-gray-500">{{ $t('loan.specialTerms') }}</p>
                  <p class="text-sm text-gray-600">{{ offer.specialTerms }}</p>
                </div>
              </div>
            </div>
          </section>

          <!-- Reviews -->
          <ReviewSection
            v-if="property"
            target-type="property"
            :target-id="property.id"
            :average-rating="property.averageRating"
            :review-count="property.reviewCount"
            @review-added="fetchProperty"
          />
        </div>

        <!-- Sidebar -->
        <aside class="order-1 lg:order-none lg:col-span-1">
          <div class="space-y-4 lg:sticky lg:top-24">
            <!-- Price + contact -->
            <div ref="contactCardEl" class="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <div class="mb-1 flex items-center gap-2">
                <span :class="{ 'bg-blue-100 text-blue-700': property.category === 'FOR_SALE', 'bg-green-100 text-green-700': property.category === 'FOR_RENTAL' }" class="rounded-full px-2.5 py-0.5 text-xs font-semibold">
                  {{ property.category === 'FOR_SALE' ? $t('common.forSale') : $t('common.forRental') }}
                </span>
              </div>
              <div v-if="property.priceETB" class="flex items-baseline gap-1">
                <span class="text-3xl font-bold tracking-tight text-gray-900">{{ formatPrice(property.priceETB, 'ETB') }}</span>
                <span v-if="property.category === 'FOR_RENTAL'" class="text-sm font-medium text-gray-500">/{{ $t('property.month') || 'month' }}</span>
              </div>
              <p v-if="property.priceUSD" class="mt-0.5 text-base font-semibold text-gray-500">{{ formatPrice(property.priceUSD, 'USD') }}</p>
              <p v-if="!property.priceETB && !property.priceUSD" class="text-base text-gray-500">{{ $t('property.priceNotSet') }}</p>

              <button
                v-if="!adminView"
                @click="showContactModal = true"
                class="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
              >
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                {{ $t('property.contact') }}
              </button>
              <router-link
                v-if="canPlacePurchaseOrder"
                :to="`/properties/${property.id}/purchase`"
                class="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gold-400 px-4 py-3 text-sm font-semibold text-primary-950 transition-colors hover:bg-gold-500"
              >
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" /></svg>
                {{ financingOffers.length ? $t('purchase.cta.withFinancing') : $t('purchase.cta.cash') }}
              </router-link>
              <button
                v-if="canCreatePropertyLoan"
                @click="showLoanModal = true"
                class="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-primary-300 px-4 py-3 text-sm font-semibold text-primary-700 transition-colors hover:bg-primary-50"
              >
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                Create Property Credit
              </button>
              <a
                v-if="companyPhones.length"
                :href="`tel:${companyPhones[0]}`"
                class="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 transition-colors hover:border-primary-400 hover:bg-primary-50"
              >
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                {{ companyPhones[0] }}
              </a>
            </div>

            <!-- Ask about this property (desktop; phones use the contact sheet) -->
            <div v-if="!adminView" id="enquire" class="hidden rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:block">
              <p class="text-xs font-semibold uppercase tracking-wide text-primary-600">{{ $t('enquiry.eyebrow') }}</p>
              <h2 class="mt-1 text-lg font-bold text-gray-900">{{ $t('enquiry.propertyTitle') }}</h2>
              <p class="mt-1 text-sm text-gray-500">{{ $t('enquiry.propertySubtitle') }}</p>
              <div class="mt-4">
                <ListingEnquiryForm
                  :property-id="property.id"
                  :subject-title="property.title"
                  :company-name="company?.name || property.realEstateCompanyName || ''"
                  source="property-sidebar"
                />
              </div>
            </div>

            <!-- Listed by -->
            <div v-if="company || property.realEstateCompanyName" class="rounded-2xl border border-gray-200 bg-white p-6">
              <p class="mb-3 text-xs font-semibold uppercase tracking-wide text-primary-600">{{ $t('property.realEstateCompany') }}</p>
              <div class="flex items-center gap-3">
                <div v-if="company && company.logoUrl" class="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-white">
                  <img :src="mediaUrl(company.logoUrl)" :alt="company.name" class="h-full w-full object-contain p-1" />
                </div>
                <div v-else class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-lg font-bold text-primary-700">
                  {{ ((company && company.name) || property.realEstateCompanyName || '?').charAt(0).toUpperCase() }}
                </div>
                <div class="min-w-0">
                  <p class="flex items-center gap-1.5 font-semibold text-gray-900">
                    <span class="truncate">{{ (company && company.name) || property.realEstateCompanyName }}</span>
                    <VerifiedBadge :level="getVerificationLevel(property)" size="sm" />
                  </p>
                  <p v-if="company && (company.city || company.country)" class="truncate text-xs text-gray-500">
                    {{ company.city }}{{ company.city && company.country ? ', ' : '' }}{{ company.country }}
                  </p>
                </div>
              </div>

              <div v-if="company && hasSocialOnOrg(company)" class="mt-4 border-t border-gray-100 pt-4">
                <OrganizationSocialLinks
                  compact
                  :facebook-url="company.facebookUrl"
                  :instagram-url="company.instagramUrl"
                  :linkedin-url="company.linkedinUrl"
                  :twitter-url="company.twitterUrl"
                  :youtube-url="company.youtubeUrl"
                />
              </div>

              <div v-if="company" class="mt-4 space-y-2 border-t border-gray-100 pt-4 text-sm">
                <a v-if="company.email" :href="`mailto:${company.email}`" class="flex items-center gap-2 text-gray-600 hover:text-primary-600">
                  <svg class="h-4 w-4 shrink-0 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                  <span class="truncate">{{ company.email }}</span>
                </a>
                <a v-if="company.website" :href="company.website" target="_blank" rel="noopener noreferrer" class="flex items-center gap-2 text-gray-600 hover:text-primary-600">
                  <svg class="h-4 w-4 shrink-0 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" /></svg>
                  <span class="truncate">{{ company.website }}</span>
                </a>
                <p v-if="company.address" class="flex items-start gap-2 text-gray-600">
                  <svg class="mt-0.5 h-4 w-4 shrink-0 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                  <span>{{ company.address }}{{ company.city ? `, ${company.city}` : '' }}</span>
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>

    <!-- Contact Modal -->
    <div
      v-if="showContactModal"
      class="fixed inset-0 z-[100] flex items-end justify-center bg-violet-950/75 backdrop-blur-md sm:items-center sm:p-4"
      @click.self="showContactModal = false"
    >
      <div class="relative flex max-h-[min(94dvh,920px)] min-h-0 w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-gray-200 bg-white sm:rounded-3xl">
        <div class="flex shrink-0 items-center justify-between border-b border-gray-100 px-6 py-4 sm:px-8">
          <h3 class="text-xl font-bold text-gray-900 sm:text-2xl">{{ $t('property.contactInformation') }}</h3>
          <button
            type="button"
            :aria-label="$t('common.close')"
            @click="showContactModal = false"
            class="-me-2 inline-flex h-10 w-10 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-primary-600"
          >
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <div class="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 sm:px-8">
        <div class="mb-6 rounded-2xl bg-primary-50/70 p-4 sm:p-5">
          <p class="text-xs font-semibold uppercase tracking-wide text-primary-600">{{ $t('enquiry.eyebrow') }}</p>
          <p class="mt-1 text-sm text-gray-600">{{ $t('enquiry.propertySubtitle') }}</p>
          <div class="mt-3">
            <ListingEnquiryForm
              :property-id="property.id"
              :subject-title="property.title"
              :company-name="company?.name || property.realEstateCompanyName || ''"
              source="property-modal"
            />
          </div>
        </div>

        <div v-if="company">
          <div class="mb-6">
            <h4 class="text-lg font-semibold text-gray-900 mb-2">{{ company.name }}</h4>
            <p v-if="company.description" class="text-sm text-gray-500">{{ company.description }}</p>
            <div
              v-if="hasSocialOnOrg(company)"
              class="mt-4 flex flex-wrap items-center gap-2 pb-4 border-b border-gray-200"
            >
              <OrganizationSocialLinks
                compact
                :facebook-url="company.facebookUrl"
                :instagram-url="company.instagramUrl"
                :linkedin-url="company.linkedinUrl"
                :twitter-url="company.twitterUrl"
                :youtube-url="company.youtubeUrl"
              />
            </div>
          </div>

          <div class="space-y-4">
            <a
              v-if="company.email"
              :href="`mailto:${company.email}`"
              class="flex items-center gap-4 p-4 bg-white border border-gray-200 rounded-lg hover:border-primary-400 hover:bg-primary-100/20 transition-colors group"
            >
              <div class="w-12 h-12 bg-violet-950/20 rounded-lg flex items-center justify-center group-hover:bg-violet-950/30 transition-colors">
                <svg class="w-6 h-6 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
                </svg>
              </div>
              <div class="flex-1">
                <p class="text-xs text-gray-500 mb-1">{{ $t('auth.email') }}</p>
                <p class="text-base font-semibold text-gray-900">{{ company.email }}</p>
              </div>
            </a>

            <a
              v-for="(phone, idx) in companyPhones"
              :key="idx"
              :href="`tel:${phone}`"
              class="flex items-center gap-4 p-4 bg-white border border-gray-200 rounded-lg hover:border-primary-400 hover:bg-primary-100/20 transition-colors group"
            >
              <div class="w-12 h-12 bg-violet-950/20 rounded-lg flex items-center justify-center group-hover:bg-violet-950/30 transition-colors">
                <svg class="w-6 h-6 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/>
                </svg>
              </div>
              <div class="flex-1">
                <p class="text-xs text-gray-500 mb-1">{{ $t('building.phoneLabel') }}</p>
                <p class="text-base font-semibold text-gray-900">{{ phone }}</p>
              </div>
            </a>

            <div v-if="company.address" class="p-4 bg-gray-50 rounded-lg">
              <div class="flex items-start gap-4">
                <div class="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <svg class="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
                  </svg>
                </div>
                <div class="flex-1">
                  <p class="text-xs text-gray-500 mb-1">{{ $t('property.address') }}</p>
                  <p class="text-sm text-gray-900">{{ company.address }}{{ company.city ? `, ${company.city}` : '' }}{{ company.country ? `, ${company.country}` : '' }}</p>
                </div>
              </div>
            </div>

            <a
              v-if="company.website"
              :href="company.website"
              target="_blank"
              rel="noopener noreferrer"
              class="flex items-center gap-4 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group"
            >
              <div class="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center group-hover:bg-primary-200 transition-colors">
                <svg class="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"/>
                </svg>
              </div>
              <div class="flex-1">
                <p class="text-xs text-gray-500 mb-1">{{ $t('building.websiteLabel') }}</p>
                <p class="text-base font-semibold text-primary-600 truncate">{{ company.website }}</p>
              </div>
            </a>
          </div>
        </div>

        <div v-else-if="property.realEstateCompanyName" class="text-center py-8">
          <p class="text-gray-600 mb-2 flex items-center justify-center gap-2 flex-wrap">
            {{ property.realEstateCompanyName }}
            <VerifiedBadge :level="getVerificationLevel(property)" size="sm" />
          </p>
          <p class="text-sm text-gray-500">{{ $t('property.contactInformationNotAvailable') }}</p>
        </div>

        <div v-else class="text-center py-8">
          <p class="text-gray-600">{{ $t('property.contactInformationNotAvailable') }}</p>
        </div>
        </div>
      </div>
    </div>

    <!-- Gallery Modal -->
    <div
      v-if="showGalleryModal && property.images && property.images.length > 0"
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
            :src="mediaUrl(property.images[galleryIndex]?.imageUrl)"
            :alt="`${property.title} - Image ${galleryIndex + 1}`"
            class="max-w-full max-h-full object-contain"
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
            <p class="text-sm font-medium">{{ galleryIndex + 1 }} / {{ property.images.length }}</p>
            <p class="text-xs text-gray-500 mt-1">{{ property.title }}</p>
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
              v-for="(image, index) in property.images"
              :key="index"
              @click="galleryIndex = index"
              :class="[
                'flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all',
                galleryIndex === index ? 'border-white' : 'border-transparent opacity-50 hover:opacity-75'
              ]"
            >
              <img
                :src="mediaUrl(image.imageUrl)"
                :alt="`${property.title} - Thumbnail ${index + 1}`"
                class="w-full h-full object-cover"
              />
            </button>
          </div>
        </div>
      </div>
    </div>

    <PropertyLoanLinkModal
      :show="showLoanModal"
      :property-id="property?.id || String(route.params.id || '')"
      :property-label="property ? `${property.title} (${property.city}, ${property.country})` : ''"
      title="Create Property Credit"
      @close="showLoanModal = false"
      @created="handlePropertyLoanCreated"
    />

    <!-- Sticky mobile contact bar -->
    <Transition
      enter-active-class="transition ease-out duration-200"
      enter-from-class="translate-y-full"
      leave-active-class="transition ease-in duration-150"
      leave-to-class="translate-y-full"
    >
      <div
        v-if="property && showStickyCta && !adminView"
        class="lg:hidden fixed inset-x-0 bottom-0 z-[55] border-t border-gray-200 bg-white/95 backdrop-blur-sm shadow-[0_-4px_16px_rgba(0,0,0,0.08)] pb-[env(safe-area-inset-bottom)]"
      >
        <div class="flex items-center gap-3 px-4 py-3 pe-[5.5rem]">
          <div class="min-w-0 flex-1">
            <p v-if="property.priceETB" class="truncate text-base font-bold leading-tight text-gray-900">
              {{ formatPrice(property.priceETB, 'ETB') }}<span v-if="property.category === 'FOR_RENTAL'" class="text-xs font-medium text-gray-500">/{{ $t('property.month') || 'month' }}</span>
            </p>
            <p v-else-if="property.priceUSD" class="truncate text-base font-bold leading-tight text-gray-900">{{ formatPrice(property.priceUSD, 'USD') }}</p>
            <p v-else class="truncate text-sm text-gray-500">{{ $t('property.priceNotSet') }}</p>
            <p class="truncate text-xs text-gray-500">{{ property.title }}</p>
          </div>
          <a
            v-if="companyPhones.length"
            :href="`tel:${companyPhones[0]}`"
            class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gray-300 text-gray-700"
            :aria-label="companyPhones[0]"
          >
            <span class="material-icons !text-[20px] leading-none" aria-hidden="true">call</span>
          </a>
          <button
            v-if="!adminView"
            type="button"
            class="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-primary-600 px-4 text-sm font-semibold text-white hover:bg-primary-700"
            @click="showContactModal = true"
          >
            {{ $t('property.contact') }}
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAdminView, useInPortal } from '@/shared/composables/useInPortal'
import { useI18n } from 'vue-i18n'
import api, { mediaUrl } from '@/shared/api/client'
import ListingEnquiryForm from '@/features/enquiry/components/ListingEnquiryForm.vue'
import {
  getPublicSiteUrl,
  truncateMetaDescription,
  setJsonLdById,
  removeJsonLdById,
  applyNoindexRobots,
  setBreadcrumbJsonLd,
  buildAggregateRating
} from '@/utils/seo'
import { useDynamicSeo } from '@/shared/composables/useDynamicSeo'
import { useMediaWarmup } from '@/shared/composables/useMediaWarmup'
import { formatPrice as formatCurrencyPrice, formatOrganizationPhones, getVerificationLevel } from '@/shared/utils'
import { VerifiedBadge, OsmMap, Breadcrumbs } from '@/shared/components'
import OrganizationSocialLinks from '@/shared/components/OrganizationSocialLinks.vue'
import { useAuthStore } from '@/features/auth'
import ReviewSection from '@/shared/components/ReviewSection.vue'
import PropertyLoanLinkModal from '@/features/banking/components/PropertyLoanLinkModal.vue'

const route = useRoute()
// Injected, not the global $router: inside the portal pop-up "back" steps back within the pop-up.
const router = useRouter()
const { t } = useI18n()
const authStore = useAuthStore()

const PROPERTY_JSON_LD_ID = 'dynamic-property-jsonld'
const breadcrumbs = ref([])

/**
 * schema.org type for the home itself, by listing type.
 *
 * Accommodation subtypes carry floor area and room counts; LAND is not accommodation, so
 * it falls back to Place, which still takes an address. schema.org has no Condominium, and
 * Apartment is the closest true statement about a unit in a shared building.
 */
const ACCOMMODATION_TYPE_BY_PROPERTY_TYPE = {
  APARTMENT: 'Apartment',
  CONDOMINIUM: 'Apartment',
  HOUSE: 'House',
  VILLA: 'House',
  TOWNHOUSE: 'House',
  LAND: 'Place'
}

/** The home as a schema.org node, or undefined when there is nothing to say about it. */
function accommodationLd(p, locationLine) {
  const type = ACCOMMODATION_TYPE_BY_PROPERTY_TYPE[String(p.type || '').toUpperCase()] || 'Place'
  const node = { '@type': type }

  if (locationLine) {
    node.address = {
      '@type': 'PostalAddress',
      streetAddress: p.address || undefined,
      addressLocality: p.city || undefined,
      addressCountry: p.country || undefined
    }
  }
  if (Number.isFinite(Number(p.latitude)) && Number.isFinite(Number(p.longitude))) {
    node.geo = {
      '@type': 'GeoCoordinates',
      latitude: Number(p.latitude),
      longitude: Number(p.longitude)
    }
  }
  // Land has no rooms or floor area to report, and Place would reject them anyway.
  if (type !== 'Place') {
    if (Number(p.area) > 0) {
      // floorSize takes a QuantitativeValue, not a bare number. MTK is the UN/CEFACT
      // code for square metre, which is the unit the platform stores.
      node.floorSize = {
        '@type': 'QuantitativeValue',
        value: Number(p.area),
        unitCode: 'MTK'
      }
    }
    if (Number.isInteger(p.bedrooms) && p.bedrooms > 0) node.numberOfBedrooms = p.bedrooms
    if (Number.isInteger(p.bathrooms) && p.bathrooms > 0) node.numberOfBathroomsTotal = p.bathrooms
  }

  // Nothing but a bare @type says less than saying nothing.
  return Object.keys(node).length > 1 ? node : undefined
}

function syncPropertySeo(p) {
  if (!p) return
  const title = `${p.title} | Ethio Build Connect`
  const locationLine = [p.address, p.city, p.country].filter(Boolean).join(', ')
  const priceLine =
    p.priceETB != null
      ? `${formatCurrencyPrice(p.priceETB, 'ETB')}${p.category === 'FOR_RENTAL' ? ' /month' : ''}`
      : p.priceUSD != null
        ? formatCurrencyPrice(p.priceUSD, 'USD')
        : ''
  const fallbackDesc = [p.type, priceLine, locationLine].filter(Boolean).join(' · ')
  const description = truncateMetaDescription(
    (p.description && String(p.description).trim()) || fallbackDesc
  )
  const firstImg = p.images?.[0]?.imageUrl
  
  seoOptions.value = {
    title,
    description,
    imageUrl: firstImg,
    pagePath: `/properties/${p.id}`
  }

  const offerPrice = p.priceETB ?? p.priceUSD
  const currency = p.priceETB != null ? 'ETB' : 'USD'
  const listingLd = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: p.title,
    url: `${getPublicSiteUrl()}/properties/${p.id}`
  }
  if (offerPrice != null) {
    listingLd.offers = {
      '@type': 'Offer',
      priceCurrency: currency,
      price: String(offerPrice)
    }
  }
  // The address belongs to the home, not to the listing.
  //
  // RealEstateListing is a subtype of WebPage, and schema.org allows `address` only on
  // Place, Organization, Person and the geo types — so putting a PostalAddress directly
  // on the listing is invalid, which is what Search Console reported as "Invalid object
  // type for field <parent_node>". `offers` and `aggregateRating` are fine here: both are
  // allowed on CreativeWork, which WebPage descends from.
  //
  // The physical property therefore hangs off `mainEntity` — the page's primary subject —
  // as a concrete Accommodation type, which is where address, floor area and room counts
  // are all legitimate.
  const accommodation = accommodationLd(p, locationLine)
  if (accommodation) {
    listingLd.mainEntity = accommodation
  }
  // Stars in search results come from this, using the same review totals the page
  // already renders in ReviewSection. Undefined for a listing with no reviews —
  // an empty aggregateRating invalidates the whole rich result.
  const rating = buildAggregateRating(p.averageRating, p.reviewCount)
  if (rating) {
    listingLd.aggregateRating = rating
  }
  setJsonLdById(PROPERTY_JSON_LD_ID, listingLd)

  // One trail drives both the visible crumbs and the BreadcrumbList schema, so the
  // two can never drift apart.
  breadcrumbs.value = [
    { name: t('nav.home'), path: '/' },
    { name: t('nav.properties'), path: '/properties' },
    { name: p.title }
  ]
  setBreadcrumbJsonLd(breadcrumbs.value)
}
const property = ref(null)
const seoOptions = ref({})
useDynamicSeo(seoOptions)

const company = ref(null)
const companyPhones = computed(() => formatOrganizationPhones(company.value || {}))

function hasSocialOnOrg(org) {
  if (!org) return false
  return ['facebookUrl', 'instagramUrl', 'linkedinUrl', 'twitterUrl', 'youtubeUrl'].some((k) =>
    String(org[k] || '').trim()
  )
}
const financingOffers = ref([])
const loading = ref(true)
const currentImageIndex = ref(0)
const showContactModal = ref(false)

// The sticky mobile bar duplicates the inline price-and-contact card, so it only
// appears once that card has scrolled out of view. An IntersectionObserver is used
// rather than a scroll handler so this costs nothing while the card is on screen.
const contactCardEl = ref(null)
const showStickyCta = ref(false)
let contactCardObserver = null

function watchContactCard() {
  if (typeof IntersectionObserver === 'undefined') return
  contactCardObserver?.disconnect()
  const el = contactCardEl.value
  if (!el) return
  contactCardObserver = new IntersectionObserver(
    ([entry]) => { showStickyCta.value = !entry.isIntersecting },
    { rootMargin: '0px 0px -80px 0px' }
  )
  contactCardObserver.observe(el)
}
const showGalleryModal = ref(false)
const showLoanModal = ref(false)

/**
 * A buyer (or a visitor, who the route guard sends to login) can order a property that is for
 * sale and still available. Sellers and bankers never see the button on their own listings.
 */
const canPlacePurchaseOrder = computed(() => {
  if (!property.value || property.value.category !== 'FOR_SALE' || property.value.status !== 'AVAILABLE') return false
  if (adminView.value) return false
  if (!authStore.isAuthenticated) return true
  return authStore.hasRole('BUYER')
})
const galleryIndex = ref(0)
const isFavorite = ref(false)
// A management action: offered in the admin portal and the workspace only, never on the public
// page, even to a signed-in seller or admin.
const inPortal = useInPortal()
// An admin reading the record in the admin portal: no enquiry, order, bid, contact or review form.
const adminView = useAdminView()
const canCreatePropertyLoan = computed(
  () =>
    inPortal &&
    authStore.isAuthenticated &&
    (authStore.hasRole('REALTOR') || authStore.isAdmin)
)

const propertyPageMediaUrlsForWarmup = computed(() => {
  const urls = []
  const imgs = property.value?.images
  if (Array.isArray(imgs)) {
    imgs.forEach((i) => {
      if (i?.imageUrl) urls.push(i.imageUrl)
    })
  }
  if (company.value?.logoUrl) urls.push(company.value.logoUrl)
  return urls
})

useMediaWarmup(propertyPageMediaUrlsForWarmup)

const FAVORITES_STORAGE_KEY = 'housing_platform_favorites'

const loadFavorites = () => {
  try {
    const favorites = JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) || '[]')
    return favorites
  } catch (err) {
    console.error('Failed to load favorites:', err)
    return []
  }
}

const saveFavorites = (favorites) => {
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites))
  } catch (err) {
    console.error('Failed to save favorites:', err)
  }
}

const checkFavorite = () => {
  if (!property.value) return
  const favorites = loadFavorites()
  isFavorite.value = favorites.includes(property.value.id)
}

const toggleFavorite = () => {
  if (!property.value) return
  const favorites = loadFavorites()
  
  if (isFavorite.value) {
    const index = favorites.indexOf(property.value.id)
    if (index > -1) {
      favorites.splice(index, 1)
    }
    isFavorite.value = false
  } else {
    favorites.push(property.value.id)
    isFavorite.value = true
  }
  
  saveFavorites(favorites)
}

const loadProperty = async () => {
  try {
    const response = await api.get(`/properties/${route.params.id}`)
    property.value = response.data

    // Check favorite status
    checkFavorite()

    // Load company information
    if (property.value.realEstateCompanyId) {
      try {
        const companyResponse = await api.get(`/organizations/${property.value.realEstateCompanyId}`)
        company.value = companyResponse.data
      } catch (err) {
        console.error('Failed to load company:', err)
      }
    }

    // Load financing offers
    try {
      const offersResponse = await api.get(`/properties/${route.params.id}/financing-offers`)
      financingOffers.value = offersResponse.data
    } catch (err) {
      console.error('Failed to load financing offers:', err)
    }

    syncPropertySeo(property.value)
  } catch (err) {
    console.error('Failed to load property:', err)
    property.value = null
    removeJsonLdById(PROPERTY_JSON_LD_ID)
    // A record that no longer exists still renders at HTTP 200 (the SPA has no way to
    // send a 404), so without this the error page is served to Google as indexable
    // content — a soft 404. Two deleted organizations were sitting in Search
    // Console's "Crawled - currently not indexed" for exactly this reason.
    applyNoindexRobots()
  } finally {
    loading.value = false
  }
}

const googleMapsDirectionsUrl = (lat, lng) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`

const formatPrice = (price, currency = 'ETB') => {
  return formatCurrencyPrice(price, currency || 'ETB')
}

const nextImage = () => {
  if (property.value?.images && property.value.images.length > 0) {
    currentImageIndex.value = (currentImageIndex.value + 1) % property.value.images.length
  }
}

const previousImage = () => {
  if (property.value?.images && property.value.images.length > 0) {
    currentImageIndex.value = currentImageIndex.value === 0 
      ? property.value.images.length - 1 
      : currentImageIndex.value - 1
  }
}

const openGallery = (index) => {
  galleryIndex.value = index
  showGalleryModal.value = true
}

const nextGalleryImage = () => {
  if (property.value?.images && property.value.images.length > 0) {
    galleryIndex.value = (galleryIndex.value + 1) % property.value.images.length
  }
}

const previousGalleryImage = () => {
  if (property.value?.images && property.value.images.length > 0) {
    galleryIndex.value = galleryIndex.value === 0 
      ? property.value.images.length - 1 
      : galleryIndex.value - 1
  }
}

const handlePropertyLoanCreated = async () => {
  showLoanModal.value = false
  await loadProperty()
}

// Keyboard navigation for gallery
const handleKeyPress = (e) => {
  if (!showGalleryModal.value) return
  
  if (e.key === 'ArrowLeft') {
    previousGalleryImage()
  } else if (e.key === 'ArrowRight') {
    nextGalleryImage()
  } else if (e.key === 'Escape') {
    showGalleryModal.value = false
  }
}


onMounted(() => {
  loadProperty()
  window.addEventListener('keydown', handleKeyPress)
})

// The card only exists once the property has loaded and v-if has rendered the
// sidebar, so the observer is (re)attached whenever that element appears.
watch(contactCardEl, () => {
  watchContactCard()
})

watch(
  () => route.params.id,
  () => {
    loading.value = true
    showStickyCta.value = false
    removeJsonLdById(PROPERTY_JSON_LD_ID)
    loadProperty()
  }
)

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyPress)
  contactCardObserver?.disconnect()
  removeJsonLdById(PROPERTY_JSON_LD_ID)
})
</script>
