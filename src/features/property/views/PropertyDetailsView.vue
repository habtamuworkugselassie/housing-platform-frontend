<template>
  <div class="property-details-page min-h-screen bg-violet-50 pb-24 lg:pb-14">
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
        <router-link to="/marketplace/properties" class="inline-block text-gray-900 hover:text-primary-400 font-medium">
          ← Back to Properties
        </router-link>
      </div>
    </div>

    <!-- Property Content -->
    <div v-else class="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8" data-testid="property-page">
      <Breadcrumbs :crumbs="breadcrumbs" />

      <!-- Hero: the first photo, the name, and where to go next -->
      <section class="on-dark relative overflow-hidden rounded-3xl bg-primary-950 shadow-xl" data-testid="property-hero">
        <img
          v-if="heroImage"
          :src="heroImage"
          :alt="property.title"
          class="absolute inset-0 h-full w-full object-cover"
          fetchpriority="high"
        />
        <div class="absolute inset-0 bg-gradient-to-t from-primary-950 via-primary-950/70 to-primary-950/30" aria-hidden="true"></div>
        <div class="relative flex min-h-[460px] flex-col justify-between gap-8 p-5 pb-16 sm:min-h-[520px] sm:p-8 sm:pb-20 lg:min-h-[580px] lg:p-12 lg:pb-24">
          <div class="flex items-start justify-between gap-3">
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-2 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/25"
              @click="router.back()"
            >
              <span class="material-icons !text-[18px] leading-none" aria-hidden="true">arrow_back</span>
              <span>Back</span>
            </button>
            <div class="flex shrink-0 items-center gap-2">
              <span
                :class="{
                  'bg-green-100 text-green-700': property.status === 'AVAILABLE',
                  'bg-primary-100 text-primary-700': property.status === 'RESERVED',
                  'bg-gray-100 text-gray-700': property.status === 'SOLD'
                }"
                class="rounded-full px-3 py-1.5 text-xs font-semibold uppercase tracking-wide shadow-sm"
              >
                {{ recordStatusLabel(property.status) }}
              </span>
              <button
                type="button"
                @click="toggleCompare"
                :class="['flex h-9 w-9 items-center justify-center rounded-full shadow-sm transition-colors', inCompare ? 'bg-primary-600 text-white' : 'bg-white/90 text-gray-600 hover:bg-white']"
                :aria-label="inCompare ? 'Remove from compare' : 'Add to compare'"
              >
                <span class="material-icons !text-[18px] leading-none" aria-hidden="true">compare_arrows</span>
              </button>
              <button
                type="button"
                @click="toggleFavorite"
                :class="['flex h-9 w-9 items-center justify-center rounded-full shadow-sm transition-colors', isFavorite ? 'bg-red-50' : 'bg-white/90 hover:bg-white']"
                :aria-label="isFavorite ? 'Remove from favorites' : 'Add to favorites'"
              >
                <svg :class="['h-4 w-4', isFavorite ? 'fill-current text-red-600' : 'text-gray-600']" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </button>
            </div>
          </div>

          <div class="max-w-3xl text-white">
            <p v-if="heroEyebrow" class="text-xs font-bold uppercase tracking-[0.14em] text-gold-300 sm:text-[13px]" data-testid="hero-eyebrow">{{ heroEyebrow }}</p>
            <h1 class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-4xl lg:text-5xl">
              <span>{{ property.title }}</span>
              <VerifiedBadge :level="getVerificationLevel(property)" size="md" />
              <SampleBadge v-if="property.realEstateCompanySample" size="md" />
            </h1>
            <!-- The platform checked this property's papers. It says so plainly, with the dates. -->
            <p v-if="property.verificationStatus === 'VERIFIED' && property.verifiedAt" class="mt-2 inline-flex flex-wrap items-center gap-x-2 rounded-lg bg-white/10 px-3 py-1.5 text-xs text-white/90" data-testid="property-verified-note">
              <span class="material-icons !text-[16px] leading-none text-gold-400" aria-hidden="true">verified</span>
              <span class="font-semibold">{{ verifiedNote }}</span>
              <span class="text-white/70">{{ $tr('Our own check of the papers, not a legal guarantee of title.') }}</span>
            </p>
            <div class="mt-2"><ReportButton target-type="PROPERTY" :target-id="property.id" :title="property.title" dark /></div>
            <p class="mt-3 flex flex-wrap items-center gap-x-2 text-sm text-white/85 sm:text-base">
              <span v-if="typeLabel">{{ typeLabel }}</span>
              <span v-if="typeLabel" aria-hidden="true">·</span>
              <span>{{ property.category === 'FOR_RENTAL' ? $t('common.forRental') : $t('common.forSale') }}</span>
              <span v-if="place" aria-hidden="true">·</span>
              <span v-if="place" class="inline-flex items-center gap-1">
                <span class="material-icons !text-[16px] leading-none" aria-hidden="true">location_on</span>{{ place }}
              </span>
              <span v-if="lastUpdatedLabel" aria-hidden="true">·</span>
              <span v-if="lastUpdatedLabel" class="text-white/70">{{ lastUpdatedLabel }}</span>
            </p>
            <div class="mt-6 flex flex-wrap gap-2.5 sm:gap-3">
              <router-link
                :to="{ hash: '#overview' }"
                class="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-primary-900 shadow-sm transition-colors hover:bg-primary-50"
                data-testid="hero-details"
              >
                <span>See details</span>
                <span class="material-icons !text-[18px] leading-none" aria-hidden="true">south</span>
              </router-link>
              <router-link
                v-if="hasTour"
                :to="{ hash: '#virtual-tour' }"
                class="inline-flex items-center gap-2 rounded-xl bg-gold-400 px-5 py-3 text-sm font-semibold text-primary-950 shadow-sm transition-colors hover:bg-gold-500"
                data-testid="hero-tour"
              >
                <span class="material-icons !text-[18px] leading-none" aria-hidden="true">360</span>
                <span>360° virtual tour</span>
              </router-link>
              <button
                v-if="images.length"
                type="button"
                class="inline-flex items-center gap-2 rounded-xl border border-white/40 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                @click="openGallery(0)"
              >
                <span class="material-icons !text-[18px] leading-none" aria-hidden="true">photo_library</span>
                <span>View photos</span>
                <span class="rounded-full bg-white/20 px-2 py-0.5 text-xs">{{ images.length }}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- Key facts -->
      <dl
        class="relative z-10 mx-2 -mt-10 grid grid-cols-2 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-lg sm:mx-6 sm:-mt-12 sm:grid-cols-4 lg:mx-12"
        data-testid="key-facts"
      >
        <div v-if="withRooms" class="border-b border-e border-gray-100 p-4 sm:border-b-0 sm:p-5">
          <dt class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('property.bedrooms') }}</dt>
          <dd class="mt-1 text-lg font-bold text-gray-900 sm:text-xl">{{ property.bedrooms || '—' }}</dd>
        </div>
        <!-- A shop or land: the floor instead of bedrooms. -->
        <div v-else class="border-b border-e border-gray-100 p-4 sm:border-b-0 sm:p-5" data-testid="key-floor">
          <dt class="text-xs font-semibold uppercase tracking-wide text-gray-500">Floor</dt>
          <dd class="mt-1 text-lg font-bold text-gray-900 sm:text-xl">
            <template v-if="property.floorNumber === 0">Ground floor</template>
            <template v-else-if="property.floorNumber != null">{{ property.floorNumber }}</template>
            <template v-else>—</template>
          </dd>
        </div>
        <div class="border-b border-gray-100 p-4 sm:border-b-0 sm:border-e sm:p-5">
          <dt class="text-xs font-semibold uppercase tracking-wide text-gray-500">Size</dt>
          <dd class="mt-1 text-lg font-bold text-gray-900 sm:text-xl">
            <template v-if="property.area">{{ property.area }}<span class="text-sm font-medium text-gray-500"> m²</span></template>
            <template v-else>—</template>
          </dd>
        </div>
        <div class="border-e border-gray-100 p-4 sm:p-5">
          <dt class="text-xs font-semibold uppercase tracking-wide text-gray-500">Price</dt>
          <dd class="mt-1 text-lg font-bold text-gray-900 sm:text-xl" data-testid="key-price">
            <span v-if="priceOnRequest" class="text-base sm:text-lg">Price on request</span>
            <template v-else>{{ mainPrice }}<span v-if="property.category === 'FOR_RENTAL'" class="text-sm font-medium text-gray-500">/{{ $t('property.month') || 'month' }}</span></template>
          </dd>
        </div>
        <div v-if="hasTour" class="p-4 sm:p-5">
          <dt class="text-xs font-semibold uppercase tracking-wide text-gray-500">Virtual tour</dt>
          <dd class="mt-1">
            <router-link :to="{ hash: '#virtual-tour' }" class="inline-flex items-center gap-1 text-lg font-bold text-primary-700 hover:underline sm:text-xl" data-testid="key-tour">
              <span class="material-icons !text-[22px] leading-none" aria-hidden="true">360</span>360°
            </router-link>
          </dd>
        </div>
        <div v-else-if="withRooms" class="p-4 sm:p-5">
          <dt class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('property.bathrooms') }}</dt>
          <dd class="mt-1 text-lg font-bold text-gray-900 sm:text-xl">{{ property.bathrooms || '—' }}</dd>
        </div>
        <div v-else class="p-4 sm:p-5">
          <dt class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('property.type') }}</dt>
          <dd class="mt-1 text-lg font-bold text-gray-900 sm:text-xl">{{ typeLabel }}</dd>
        </div>
      </dl>

      <!-- Two columns: the home on the left, price and contact on the right -->
      <div class="mt-8 grid grid-cols-1 gap-6 lg:mt-12 lg:grid-cols-3 lg:gap-8">
        <div class="min-w-0 space-y-6 lg:col-span-2 lg:space-y-8">
          <!-- Overview -->
          <section id="overview" class="scroll-mt-24 rounded-2xl border border-gray-200 bg-white p-5 sm:p-8" data-testid="overview">
            <p class="text-[13px] font-bold uppercase tracking-[0.12em] text-primary-600">Overview</p>
            <h2 class="mt-1 text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">About this home</h2>
            <p class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium text-gray-700" data-testid="spec-line">
              <span v-if="property.bedrooms" class="inline-flex items-center gap-1"><span class="material-icons !text-[18px] leading-none text-primary-500" aria-hidden="true">bed</span>{{ property.bedrooms }} {{ $t('property.bedrooms') }}</span>
              <span v-if="property.bathrooms" class="inline-flex items-center gap-1"><span class="material-icons !text-[18px] leading-none text-primary-500" aria-hidden="true">shower</span>{{ property.bathrooms }} {{ $t('property.bathrooms') }}</span>
              <span v-if="property.area" class="inline-flex items-center gap-1"><span class="material-icons !text-[18px] leading-none text-primary-500" aria-hidden="true">square_foot</span>{{ property.area }} m²</span>
              <span v-if="property.floorNumber === 0" class="inline-flex items-center gap-1"><span class="material-icons !text-[18px] leading-none text-primary-500" aria-hidden="true">layers</span>Ground floor</span>
              <span v-else-if="property.floorNumber" class="inline-flex items-center gap-1"><span class="material-icons !text-[18px] leading-none text-primary-500" aria-hidden="true">layers</span>{{ $t('property.floor') }} {{ property.floorNumber }}{{ property.totalFloors ? `/${property.totalFloors}` : '' }}</span>
            </p>
            <p v-if="property.description" class="mt-5 whitespace-pre-line leading-relaxed text-gray-600">{{ property.description }}</p>

            <div v-if="areaRows.length" class="mt-6" data-testid="area-breakdown">
              <h3 class="text-sm font-bold uppercase tracking-wide text-gray-900">Area breakdown</h3>
              <dl class="mt-3 grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                <div v-for="row in areaRows" :key="row.label" class="flex items-center justify-between gap-4 border-b border-gray-100 py-2.5">
                  <dt class="text-sm text-gray-600">{{ row.label }}</dt>
                  <dd class="text-sm font-semibold text-gray-900">{{ row.sizes.join(' + ') }} m²</dd>
                </div>
              </dl>
            </div>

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

          <!-- Gallery -->
          <section v-if="images.length" class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-8" data-testid="gallery">
            <div class="mb-4 flex items-end justify-between gap-3">
              <div>
                <p class="text-[13px] font-bold uppercase tracking-[0.12em] text-primary-600">Gallery</p>
                <h2 class="mt-1 text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">Photos</h2>
              </div>
              <button type="button" class="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 transition-colors hover:border-primary-400 hover:bg-primary-50" @click="openGallery(currentImageIndex)">
                <span class="material-icons !text-[18px] leading-none" aria-hidden="true">fullscreen</span>
                <span>View all photos</span>
              </button>
            </div>
            <div class="group relative overflow-hidden rounded-2xl bg-gray-100">
              <div class="aspect-[4/3] w-full sm:aspect-[16/10]">
                <img
                  :src="thumbUrl(images[currentImageIndex]?.imageUrl, 1280)"
                  :alt="property.title"
                  class="h-full w-full cursor-zoom-in object-cover transition duration-300"
                  @click="openGallery(currentImageIndex)"
                />
              </div>
              <button
                v-if="images.length > 1"
                @click="previousImage"
                class="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-gray-900 shadow-md transition hover:bg-white"
                aria-label="Previous image"
              >
                <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" /></svg>
              </button>
              <button
                v-if="images.length > 1"
                @click="nextImage"
                class="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-gray-900 shadow-md transition hover:bg-white"
                aria-label="Next image"
              >
                <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" /></svg>
              </button>
              <span class="absolute bottom-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                {{ currentImageIndex + 1 }} / {{ images.length }}
              </span>
            </div>
            <div v-if="images.length > 1" class="mt-3 flex gap-2 overflow-x-auto pb-1">
              <button
                v-for="(image, index) in images"
                :key="image.id || index"
                type="button"
                @click="currentImageIndex = index"
                :class="['h-16 w-24 shrink-0 overflow-hidden rounded-lg ring-2 transition sm:h-20 sm:w-28', currentImageIndex === index ? 'ring-primary-500' : 'ring-transparent opacity-70 hover:opacity-100']"
                :aria-label="`Photo ${index + 1}`"
              >
                <img :src="thumbUrl(image.imageUrl, 320)" :alt="`${property.title} photo ${index + 1}`" class="h-full w-full object-cover" loading="lazy" />
              </button>
            </div>
          </section>

          <!-- 360° virtual tour -->
          <PropertyTourSection v-if="hasTour" :tour="tour" :property-id="property.id" :poster="images[0]?.imageUrl || ''" />

          <!-- Features -->
          <section class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-8" data-testid="amenities">
            <p class="text-[13px] font-bold uppercase tracking-[0.12em] text-primary-600">Features</p>
            <h2 class="mt-1 text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">What it offers</h2>
            <ul class="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <li v-if="typeLabel" class="rounded-xl border border-gray-100 bg-violet-50/60 p-4">
                <span class="material-icons !text-[24px] leading-none text-primary-600" aria-hidden="true">home_work</span>
                <p class="mt-2 text-sm font-bold text-gray-900">{{ typeLabel }}</p>
                <p class="text-xs text-gray-500">{{ $t('property.type') }}</p>
              </li>
              <li class="rounded-xl border border-gray-100 bg-violet-50/60 p-4">
                <span class="material-icons !text-[24px] leading-none text-primary-600" aria-hidden="true">sell</span>
                <p class="mt-2 text-sm font-bold text-gray-900">{{ property.category === 'FOR_RENTAL' ? $t('common.forRental') : $t('common.forSale') }}</p>
                <p class="text-xs text-gray-500">{{ $t('property.category') }}</p>
              </li>
              <li v-if="property.bedrooms" class="rounded-xl border border-gray-100 bg-violet-50/60 p-4">
                <span class="material-icons !text-[24px] leading-none text-primary-600" aria-hidden="true">bed</span>
                <p class="mt-2 text-sm font-bold text-gray-900">{{ property.bedrooms }}</p>
                <p class="text-xs text-gray-500">{{ $t('property.bedrooms') }}</p>
              </li>
              <li v-if="property.bathrooms" class="rounded-xl border border-gray-100 bg-violet-50/60 p-4">
                <span class="material-icons !text-[24px] leading-none text-primary-600" aria-hidden="true">shower</span>
                <p class="mt-2 text-sm font-bold text-gray-900">{{ property.bathrooms }}</p>
                <p class="text-xs text-gray-500">{{ $t('property.bathrooms') }}</p>
              </li>
              <li v-if="property.area" class="rounded-xl border border-gray-100 bg-violet-50/60 p-4">
                <span class="material-icons !text-[24px] leading-none text-primary-600" aria-hidden="true">square_foot</span>
                <p class="mt-2 text-sm font-bold text-gray-900">{{ property.area }} m²</p>
                <p class="text-xs text-gray-500">{{ $t('property.sqMeters') }}</p>
              </li>
              <li v-if="property.floorNumber != null && (property.floorNumber || !withRooms)" class="rounded-xl border border-gray-100 bg-violet-50/60 p-4">
                <span class="material-icons !text-[24px] leading-none text-primary-600" aria-hidden="true">layers</span>
                <p v-if="property.floorNumber === 0" class="mt-2 text-sm font-bold text-gray-900">Ground floor</p>
                <p v-else class="mt-2 text-sm font-bold text-gray-900">{{ property.floorNumber }}{{ property.totalFloors ? `/${property.totalFloors}` : '' }}</p>
                <p class="text-xs text-gray-500">{{ $t('property.floor') }}</p>
              </li>
              <li v-if="property.isFullyFurnished" class="rounded-xl border border-gray-100 bg-violet-50/60 p-4">
                <span class="material-icons !text-[24px] leading-none text-primary-600" aria-hidden="true">weekend</span>
                <p class="mt-2 text-sm font-bold text-gray-900">{{ $t('common.fullyFurnished') }}</p>
                <p class="text-xs text-gray-500">{{ $t('property.furnished') }}</p>
              </li>
              <li v-if="property.constructionStatus" class="rounded-xl border border-gray-100 bg-violet-50/60 p-4">
                <span class="material-icons !text-[24px] leading-none text-primary-600" aria-hidden="true">construction</span>
                <p class="mt-2 text-sm font-bold text-gray-900">{{ property.constructionStatus }}</p>
                <p class="text-xs text-gray-500">{{ $t('property.construction') }}</p>
              </li>
              <li v-if="property.buildingName" class="rounded-xl border border-gray-100 bg-violet-50/60 p-4">
                <span class="material-icons !text-[24px] leading-none text-primary-600" aria-hidden="true">apartment</span>
                <p class="mt-2 text-sm font-bold text-gray-900">{{ property.buildingName }}<span v-if="property.unitNumber"> · {{ property.unitNumber }}</span></p>
                <p class="text-xs text-gray-500">Building</p>
              </li>
              <li v-if="property.state" class="rounded-xl border border-gray-100 bg-violet-50/60 p-4">
                <span class="material-icons !text-[24px] leading-none text-primary-600" aria-hidden="true">map</span>
                <p class="mt-2 text-sm font-bold text-gray-900">{{ property.state }}</p>
                <p class="text-xs text-gray-500">{{ $t('property.state') }}</p>
              </li>
              <li v-if="property.zipCode" class="rounded-xl border border-gray-100 bg-violet-50/60 p-4">
                <span class="material-icons !text-[24px] leading-none text-primary-600" aria-hidden="true">markunread_mailbox</span>
                <p class="mt-2 text-sm font-bold text-gray-900">{{ property.zipCode }}</p>
                <p class="text-xs text-gray-500">{{ $t('property.zipCode') }}</p>
              </li>
              <li v-if="hasTour" class="rounded-xl border border-gray-100 bg-violet-50/60 p-4">
                <span class="material-icons !text-[24px] leading-none text-primary-600" aria-hidden="true">360</span>
                <p class="mt-2 text-sm font-bold text-gray-900">360° virtual tour</p>
                <p class="text-xs text-gray-500">Visit online</p>
              </li>
            </ul>
          </section>

          <!-- Location -->
          <section class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-8" data-testid="location">
            <p class="text-[13px] font-bold uppercase tracking-[0.12em] text-primary-600">Location</p>
            <h2 class="mt-1 text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">Where it is</h2>
            <p class="mt-3 flex items-start gap-2 text-sm text-gray-700">
              <span class="material-icons !text-[18px] leading-none text-primary-500" aria-hidden="true">location_on</span>
              <span>{{ fullAddress }}</span>
            </p>
            <div class="mt-4 overflow-hidden rounded-xl border border-gray-200">
              <OsmMap
                v-if="hasCoordinates"
                :latitude="property.latitude"
                :longitude="property.longitude"
                :marker-title="property.title"
                height="340px"
                :zoom="15"
              />
              <div v-else class="flex h-40 items-center justify-center bg-gray-50 sm:h-48">
                <p class="px-4 text-sm text-gray-500">{{ $t('property.locationNotAvailable') || 'Location not available' }}</p>
              </div>
            </div>
            <a
              v-if="hasCoordinates"
              :href="googleMapsDirectionsUrl(property.latitude, property.longitude)"
              target="_blank"
              rel="noopener noreferrer"
              class="mt-4 inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:border-primary-400 hover:bg-primary-50"
            >
              <span class="material-icons !text-[18px] leading-none" aria-hidden="true">directions</span>
              {{ $t('common.openInGoogleMaps') || 'Open in Google Maps' }}
            </a>
          </section>

          <!-- Financing -->
          <section v-if="financingOffers.length" class="rounded-2xl border border-gray-200 bg-white p-5 sm:p-8" data-testid="financing">
            <p class="text-[13px] font-bold uppercase tracking-[0.12em] text-primary-600">Financing</p>
            <h2 class="mb-5 mt-1 text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">{{ $t('property.financingOptions') }}</h2>
            <div class="space-y-4">
              <div v-for="offer in financingOffers" :key="offer.id" class="hover-lift rounded-2xl border border-gray-200 bg-gray-50 p-5 hover:border-primary-300">
                <div class="mb-2 flex flex-wrap items-center gap-3">
                  <h3 class="text-base font-bold text-gray-900">{{ offer.creditProductName || $tr('Financing offer') }}</h3>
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

          <!-- Mortgage estimate: only for a sale, and only when a bank offer carries a rate -->
          <MortgageEstimator
            v-if="property.category === 'FOR_SALE'"
            :price="property.priceETB || 0"
            :offers="financingOffers"
          />
        </div>

        <!-- Price, enquiry and the company -->
        <aside class="lg:col-span-1">
          <div class="space-y-4 lg:sticky lg:top-24">
            <div ref="contactCardEl" class="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm" data-testid="price-card">
              <div class="mb-1 flex items-center gap-2">
                <span :class="{ 'bg-blue-100 text-blue-700': property.category === 'FOR_SALE', 'bg-green-100 text-green-700': property.category === 'FOR_RENTAL' }" class="rounded-full px-2.5 py-0.5 text-xs font-semibold">
                  {{ property.category === 'FOR_SALE' ? $t('common.forSale') : $t('common.forRental') }}
                </span>
              </div>
              <p v-if="priceOnRequest" class="text-2xl font-bold tracking-tight text-gray-900">Price on request</p>
              <template v-else>
                <div v-if="property.priceETB" class="flex items-baseline gap-1">
                  <span class="text-3xl font-bold tracking-tight text-gray-900">{{ formatPrice(property.priceETB, 'ETB') }}</span>
                  <span v-if="property.category === 'FOR_RENTAL'" class="text-sm font-medium text-gray-500">/{{ $t('property.month') || 'month' }}</span>
                </div>
                <p v-if="property.priceUSD" class="mt-0.5 text-base font-semibold text-gray-500">{{ formatPrice(property.priceUSD, 'USD') }}</p>
              </template>

              <button
                @click="showContactModal = true"
                class="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
              >
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                {{ $t('property.contact') }}
              </button>
              <router-link
                v-if="canPlacePurchaseOrder"
                :to="`/marketplace/properties/${property.id}/purchase`"
                class="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gold-400 px-4 py-3 text-sm font-semibold text-primary-950 transition-colors hover:bg-gold-500"
              >
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" /></svg>
                {{ financingOffers.length ? $t('purchase.cta.withFinancing') : $t('purchase.cta.cash') }}
              </router-link>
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
            <div id="enquire" class="hidden rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:block">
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
            <div v-if="company || property.realEstateCompanyName" class="rounded-2xl border border-gray-200 bg-white p-6" data-testid="listed-by">
              <p class="mb-3 text-xs font-semibold uppercase tracking-wide text-primary-600">{{ $t('property.realEstateCompany') }}</p>
              <div class="flex items-center gap-3">
                <div v-if="company && company.logoUrl" class="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-white">
                  <img :src="thumbUrl(company.logoUrl, 320)" :alt="company.name" class="h-full w-full object-contain p-1" />
                </div>
                <div v-else class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-lg font-bold text-primary-700">
                  {{ companyName.charAt(0).toUpperCase() || '?' }}
                </div>
                <div class="min-w-0">
                  <p class="flex items-center gap-1.5 font-semibold text-gray-900">
                    <span class="truncate">{{ companyName }}</span>
                    <VerifiedBadge :level="getVerificationLevel(property)" size="sm" />
                  </p>
                  <p v-if="company && (company.city || company.country)" class="truncate text-xs text-gray-500">
                    {{ formatAddress([company.city, company.country]) }}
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

      <!-- Reviews -->
      <div class="mt-6 lg:mt-8">
        <ReviewSection
          target-type="property"
          :target-id="property.id"
          :average-rating="property.averageRating"
          :review-count="property.reviewCount"
          @review-added="refreshRating"
        />
      </div>

      <!-- More from the company -->
      <section v-if="moreFromCompany.length" class="mt-12 lg:mt-16" data-testid="more-from-company">
        <div class="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p class="text-[13px] font-bold uppercase tracking-[0.12em] text-primary-600">More from</p>
            <h2 class="mt-1 text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">{{ companyName }}</h2>
          </div>
          <router-link
            v-if="property.realEstateCompanyId"
            :to="companyPath(property.realEstateCompanyId)"
            class="inline-flex items-center gap-1 text-sm font-semibold text-primary-700 hover:underline"
          >
            <span>See the company</span>
            <span class="material-icons !text-[18px] leading-none" aria-hidden="true">arrow_forward</span>
          </router-link>
        </div>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          <ListingCard v-for="item in moreFromCompany" :key="item.id" :item="item" />
        </div>
      </section>

      <!-- Closing call to action -->
      <section class="on-dark relative mt-12 overflow-hidden rounded-3xl bg-primary-950 px-6 py-10 text-white sm:px-10 sm:py-12 lg:mt-16" data-testid="closing-cta">
        <div class="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary-600/30 blur-3xl" aria-hidden="true"></div>
        <div class="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-gold-400/20 blur-3xl" aria-hidden="true"></div>
        <div class="relative flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
          <div class="max-w-xl">
            <p class="text-[13px] font-bold uppercase tracking-[0.12em] text-gold-300">{{ property.title }}</p>
            <h2 class="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">Interested in this home?</h2>
            <p class="mt-2 text-sm leading-relaxed text-white/80 sm:text-base">Ask a question, arrange a visit, or start your purchase. The company answers you directly.</p>
          </div>
          <div class="flex shrink-0 flex-col gap-3 sm:flex-row">
            <button
              type="button"
              class="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-white px-5 py-3 text-sm font-semibold text-primary-900 transition-colors hover:bg-primary-50"
              @click="showContactModal = true"
            >
              <span class="material-icons !text-[18px] leading-none" aria-hidden="true">chat</span>
              {{ $t('property.contact') }}
            </button>
            <router-link
              v-if="canPlacePurchaseOrder"
              :to="`/marketplace/properties/${property.id}/purchase`"
              class="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gold-400 px-5 py-3 text-sm font-semibold text-primary-950 transition-colors hover:bg-gold-500"
            >
              <span class="material-icons !text-[18px] leading-none" aria-hidden="true">verified</span>
              {{ $t('purchase.cta.cash') }}
            </router-link>
            <router-link
              v-if="hasTour"
              :to="{ hash: '#virtual-tour' }"
              class="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/40 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              <span class="material-icons !text-[18px] leading-none" aria-hidden="true">360</span>
              <span>Take the 360° tour</span>
            </router-link>
          </div>
        </div>
      </section>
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

            <ContactChatButtons
              :phone="companyPhones[0] || property.realEstateCompanyPhone || ''"
              :telegram-url="company.telegramUrl"
            />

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
                  <p class="text-sm text-gray-900">{{ formatAddress([company.address, company.city, company.country]) }}</p>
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
          <ContactChatButtons
            class="justify-center"
            :phone="property.realEstateCompanyPhone || ''"
            :telegram-url="property.realEstateCompanyTelegramUrl"
          />
          <p class="text-sm text-gray-500">{{ $t('property.contactInformationNotAvailable') }}</p>
        </div>

        <div v-else class="text-center py-8">
          <p class="text-gray-600">{{ $t('property.contactInformationNotAvailable') }}</p>
        </div>
        </div>
      </div>
    </div>

    <!-- Gallery Modal -->
    <!-- Full-screen photos, above everything on the page. -->
    <MediaViewer v-model:open="showGalleryModal" v-model:start="galleryIndex" :items="galleryItems" :title="property?.title || ''" />


    <!-- Sticky mobile contact bar -->
    <Transition
      enter-active-class="transition ease-out duration-200"
      enter-from-class="translate-y-full"
      leave-active-class="transition ease-in duration-150"
      leave-to-class="translate-y-full"
    >
      <div
        v-if="property && showStickyCta"
        data-testid="sticky-cta"
        class="lg:hidden fixed inset-x-0 bottom-0 z-[55] border-t border-gray-200 bg-white/95 backdrop-blur-sm shadow-[0_-4px_16px_rgba(0,0,0,0.08)] pb-[env(safe-area-inset-bottom)]"
      >
        <div class="flex items-center gap-3 px-4 py-3 pe-[5.5rem]">
          <div class="min-w-0 flex-1">
            <p v-if="priceOnRequest" class="truncate text-base font-bold leading-tight text-gray-900">Price on request</p>
            <p v-else-if="property.priceETB" class="truncate text-base font-bold leading-tight text-gray-900">
              {{ formatPrice(property.priceETB, 'ETB') }}<span v-if="property.category === 'FOR_RENTAL'" class="text-xs font-medium text-gray-500">/{{ $t('property.month') || 'month' }}</span>
            </p>
            <p v-else-if="property.priceUSD" class="truncate text-base font-bold leading-tight text-gray-900">{{ formatPrice(property.priceUSD, 'USD') }}</p>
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
            type="button"
            class="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-primary-600 px-4 text-sm font-semibold text-white hover:bg-primary-700"
            @click="showContactModal = true"
          >
            {{ $t('property.contact') }}
          </button>
        </div>
      </div>
    </Transition>

    <PropertyCompareTray />
  </div>
</template>

<script setup>
import { sponsorTierLabel, recordStatusLabel } from '@/shared/publicLabels'
import { isSaved, toggleSaved } from '@/shared/favorites'
import ReportButton from '@/shared/components/ReportButton.vue'
import ContactChatButtons from '@/shared/components/ContactChatButtons.vue'
import { companyPath, propertyPath } from '@/shared/publicPaths'
import { ref, onMounted, onUnmounted, computed, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import api, { mediaUrl, thumbUrl } from '@/shared/api/client'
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
import { trf, trv } from '@/i18n/autoText'
import { formatPrice as formatCurrencyPrice, formatOrganizationPhones, getVerificationLevel, formatAddress } from '@/shared/utils'
import { VerifiedBadge, OsmMap, Breadcrumbs, ListingCard } from '@/shared/components'
import SampleBadge from '@/shared/components/SampleBadge.vue'
import OrganizationSocialLinks from '@/shared/components/OrganizationSocialLinks.vue'
import ReviewSection from '@/shared/components/ReviewSection.vue'
import PropertyTourSection from '../components/PropertyTourSection.vue'
import MortgageEstimator from '../components/MortgageEstimator.vue'
import PropertyCompareTray from '../components/PropertyCompareTray.vue'
import { usePropertyCompare } from '../composables/usePropertyCompare'
import MediaViewer from '@/shared/components/MediaViewer.vue'
import { tourApi } from '../api/tour.api'
import { tourHasContent } from '../tour/tourHosts'
import { areaBreakdown } from '../utils/areaBreakdown'
import { hasRooms, propertyTypeLabel } from '../propertyTypes'

const route = useRoute()
// Injected, not the global $router: inside the portal pop-up "back" steps back within the pop-up.
const router = useRouter()
const { t } = useI18n()

const PROPERTY_JSON_LD_ID = 'dynamic-property-jsonld'
const breadcrumbs = ref([])

/**
 * schema.org type for the home itself, by listing type.
 *
 * Accommodation subtypes carry floor area and room counts; LAND and SHOP are not accommodation, so
 * it falls back to Place, which still takes an address. schema.org has no Condominium, and
 * Apartment is the closest true statement about a unit in a shared building.
 */
const ACCOMMODATION_TYPE_BY_PROPERTY_TYPE = {
  APARTMENT: 'Apartment',
  CONDOMINIUM: 'Apartment',
  HOUSE: 'House',
  VILLA: 'House',
  TOWNHOUSE: 'House',
  LAND: 'Place',
  SHOP: 'Place'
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
  const locationLine = formatAddress([p.address, p.city, p.country])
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
    pagePath: propertyPath(p.id)
  }

  const offerPrice = p.priceETB ?? p.priceUSD
  const currency = p.priceETB != null ? 'ETB' : 'USD'
  const listingLd = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: p.title,
    url: `${getPublicSiteUrl()}${propertyPath(p.id)}`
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
    { name: t('nav.properties'), path: '/marketplace/properties' },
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

// The 360° tour, fetched only for a property that has one (hasVirtualTour on the property).
const tour = ref(null)
const hasTour = computed(() => tourHasContent(tour.value))
// Up to three other homes from the same company, for "More from".
const moreFromCompany = ref([])

const images = computed(() => (Array.isArray(property.value?.images) ? property.value.images : []))
const heroImage = computed(() => thumbUrl(images.value[0]?.imageUrl, 1280) || '')
const companyName = computed(() => company.value?.name || property.value?.realEstateCompanyName || '')
const place = computed(() => formatAddress([property.value?.address, property.value?.city]))
const fullAddress = computed(() => formatAddress([property.value?.address, property.value?.city, property.value?.state, property.value?.country]))
const heroEyebrow = computed(() => [companyName.value, property.value?.address || property.value?.city].filter(Boolean).join(' · '))
/** A shop or land: no bedrooms, bathrooms or furnishing to show. */
const withRooms = computed(() => hasRooms(property.value?.type))
// "Documents verified on 3 Dec 2026, valid until 3 Dec 2027."
const verifiedNote = computed(() => {
  const day = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '')
  const p = property.value
  return p?.verificationExpiresAt
    ? trf('Documents verified on {{from}}, valid until {{until}}.', { from: day(p.verifiedAt), until: day(p.verificationExpiresAt) })
    : trf('Documents verified on {{from}}.', { from: day(p?.verifiedAt) })
})
// The English label is a fixed literal (listed by the build); trv shows it in the reader's language.
const typeLabel = computed(() => trv(propertyTypeLabel(property.value?.type)))
// When the listing was last changed, shown so a visitor can judge how fresh it is. The server sends
// UTC; toLocaleDateString renders the date on the reader's device.
const lastUpdated = computed(() => {
  const iso = property.value?.updatedAt
  return iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : ''
})
const lastUpdatedLabel = computed(() =>
  lastUpdated.value ? trf('Updated {{date}}', { date: lastUpdated.value }) : ''
)
const hasCoordinates = computed(() => property.value?.latitude != null && property.value?.longitude != null)
const areaRows = computed(() => areaBreakdown(property.value?.description))
/**
 * A price the company has not published. The platform stores ETB 1 for such a home (the smallest
 * price the database accepts), which is not a price anyone should read as one.
 */
const priceOnRequest = computed(() => {
  const p = property.value || {}
  const etb = Number(p.priceETB) || 0
  const usd = Number(p.priceUSD) || 0
  return etb <= 1 && usd <= 1
})
const mainPrice = computed(() => {
  const p = property.value || {}
  return Number(p.priceETB) > 1 ? formatPrice(p.priceETB, 'ETB') : formatPrice(p.priceUSD, 'USD')
})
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

/**
 * A buyer (or a visitor, who the route guard sends to login) can order a property that is for
 * sale and still available. Sellers and bankers never see the button on their own listings.
 */
const canPlacePurchaseOrder = computed(() => {
  if (!property.value || property.value.category !== 'FOR_SALE' || property.value.status !== 'AVAILABLE') return false
  // The same for everyone: the purchase page itself tells an account that cannot buy why not.
  return true
})
const galleryIndex = ref(0)
const compare = usePropertyCompare()
// Saved properties live in shared/favorites.js: in this browser, and in the account once signed in.
const isFavorite = computed(() => (property.value ? isSaved(property.value.id) : false))
const toggleFavorite = () => {
  if (property.value) toggleSaved(property.value.id)
}
// Compare: the same browser-held list the cards and the tray share.
const inCompare = computed(() => (property.value ? compare.has(property.value.id) : false))
const toggleCompare = () => {
  if (property.value) compare.toggle({ ...property.value, type: 'property' })
}

/**
 * After a review is added, changed or deleted: the property's totals are read again for search
 * engines. A failure leaves the page as it is (reading the whole page again would replace it with
 * "not found"), and the review section shows its own list either way.
 */
const refreshRating = async () => {
  const p = property.value
  if (!p) return
  try {
    const { data } = await api.get(`/properties/${p.id}`)
    if (property.value !== p) return
    p.averageRating = data.averageRating
    p.reviewCount = data.reviewCount
    syncPropertySeo(p)
  } catch {
    /* the page stays as it is */
  }
}

const loadProperty = async () => {
  try {
    const id = route.params.id
    const response = await api.get(`/properties/${id}`)
    property.value = response.data

    // Check favorite status

    // The company, its financing offers, the tour and the company's other homes load side by side;
    // the page shows without any of them.
    const companyId = property.value.realEstateCompanyId
    const [companyRes, offersRes, tourRes, moreRes] = await Promise.allSettled([
      companyId ? api.get(`/organizations/${companyId}`) : Promise.resolve(null),
      api.get(`/properties/${id}/financing-offers`),
      property.value.hasVirtualTour ? tourApi.get(id) : Promise.resolve(null),
      companyId ? api.get(`/properties/organization/${companyId}/list`) : Promise.resolve(null)
    ])
    if (route.params.id !== id) return
    if (companyRes.status === 'fulfilled') company.value = companyRes.value?.data || null
    else console.error('Failed to load company:', companyRes.reason)
    if (offersRes.status === 'fulfilled') financingOffers.value = Array.isArray(offersRes.value?.data) ? offersRes.value.data : []
    else console.error('Failed to load financing offers:', offersRes.reason)
    tour.value = tourRes.status === 'fulfilled' ? tourRes.value : null
    const others = moreRes.status === 'fulfilled' ? moreRes.value?.data : null
    const list = Array.isArray(others) ? others : Array.isArray(others?.content) ? others.content : []
    moreFromCompany.value = list
      .filter((p) => p && p.id !== id)
      .slice(0, 3)
      .map((p) => ({ ...p, propertyType: p.type, type: 'property' }))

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
  // A link to a part of the page (/properties/:id#virtual-tour, from the app or a share) lands
  // there once the part exists.
  if (route.hash && typeof document !== 'undefined') {
    await nextTick()
    try {
      document.querySelector(route.hash)?.scrollIntoView({ behavior: 'smooth' })
    } catch {
      /* not a valid selector */
    }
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

/** The photos for the full-screen viewer. */
const galleryItems = computed(() => (property.value?.images || []).filter((i) => i?.imageUrl).map((i) => ({ url: i.imageUrl, caption: i.caption || '' })))

const openGallery = (index) => {
  galleryIndex.value = index
  showGalleryModal.value = true
}

onMounted(() => {
  loadProperty()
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
    tour.value = null
    moreFromCompany.value = []
    currentImageIndex.value = 0
    removeJsonLdById(PROPERTY_JSON_LD_ID)
    loadProperty()
  }
)

onUnmounted(() => {
  contactCardObserver?.disconnect()
  removeJsonLdById(PROPERTY_JSON_LD_ID)
})
</script>
