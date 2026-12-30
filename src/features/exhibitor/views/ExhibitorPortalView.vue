<template>
  <WorkspaceLayout active="companyProfile">
    <div class="space-y-6">
      <p v-if="loading" class="py-16 text-center text-sm text-gray-500" data-testid="loading">{{ $t('exhibitor.loading') }}</p>

      <div v-else-if="!org" class="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm" data-testid="no-organization">
        <h1 class="text-2xl font-extrabold tracking-tight">{{ $t('exhibitor.noOrgTitle') }}</h1>
        <p class="mt-2 text-sm text-gray-600">{{ $t('exhibitor.noOrgBody') }}</p>
        <div class="mt-5 flex flex-wrap justify-center gap-3">
          <router-link to="/reserve" class="rounded-full bg-primary-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-700">{{ $t('exhibitor.reserveCta') }}</router-link>
          <router-link to="/workspace" class="rounded-full border border-gray-300 px-5 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-50">{{ $t('exhibitor.goDashboard') }}</router-link>
        </div>
      </div>

      <template v-else>
        <!-- Header -->
        <div class="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6" data-testid="exhibitor-header">
          <div class="flex items-center gap-4">
            <div class="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
              <img v-if="logo" :src="mediaUrl(logo.url)" :alt="org.name" class="h-full w-full object-contain" />
              <span v-else class="material-icons text-3xl text-gray-600" aria-hidden="true">storefront</span>
            </div>
            <div>
              <p class="text-xs font-semibold uppercase tracking-[0.2em] text-primary-700">{{ $t('exhibitor.eyebrow') }}</p>
              <h1 class="text-2xl font-extrabold tracking-tight sm:text-3xl">{{ org.name }}</h1>
              <p class="mt-1 flex flex-wrap items-center gap-2 text-xs">
                <span v-if="org.sponsorshipType" class="rounded-full bg-gold-400 px-2 py-0.5 font-bold text-primary-950">{{ sponsorTierLabel(org.sponsorshipType) }}</span>
                <span class="rounded-full px-2 py-0.5 font-semibold" :class="org.status === 'APPROVED' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'" data-testid="org-status">{{ org.status === 'APPROVED' ? $t('exhibitor.live') : $t('exhibitor.underReview') }}</span>
              </p>
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            <router-link :to="companyPath(org)" class="rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">{{ $t('exhibitor.viewPublic') }}</router-link>
          </div>
        </div>

        <p v-if="notice" class="rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-green-800" data-testid="notice">{{ notice }}</p>
        <p v-if="error" class="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" data-testid="error">{{ error }}</p>

        <!-- Sponsorship the team granted (a separate record from a reserved package). Only the
             current ones: a cancelled or rejected application is history, not status. -->
        <section v-if="sponsorships.length" class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6" data-testid="sponsorships">
          <h2 class="text-lg font-bold">{{ $t('exhibitor.sponsorshipTitle') }}</h2>
          <DataTable class="mt-3" tone="plain" :columns="sponsorshipColumns" :rows="sponsorships" :searchable="false" storage-key="exhibitor-sponsorships" :row-test-id="(s) => `sponsorship-${s.id}`">
            <template #cell-sponsorshipName="{ row: s }"><span class="font-semibold">{{ s.sponsorshipName }}</span></template>
            <template #cell-status="{ row: s }">
              <span class="rounded-full px-2 py-0.5 text-[11px] font-bold" :class="s.status === 'APPROVED' ? 'bg-green-100 text-green-800' : 'bg-gold-400 text-primary-950'">{{ $t(`exhibitor.sponsorshipStatus.${s.status}`) }}</span>
            </template>
            <template #cell-period="{ row: s }">
              <span v-if="s.startDate && s.endDate">{{ $t('exhibitor.sponsorshipPeriod', { from: day(s.startDate), to: day(s.endDate) }) }}</span><span v-else>—</span>
            </template>
          </DataTable>
        </section>

        <!-- Reservations -->
        <section v-if="reservations.length" class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6" data-testid="reservations">
          <h2 class="text-lg font-bold">{{ $t('exhibitor.reservationsTitle') }}</h2>
          <DataTable class="mt-3" tone="plain" :columns="reservationColumns" :rows="reservations" :row-id="(r) => r.reference" :searchable="false" storage-key="exhibitor-reservations" :row-test-id="(r) => `reservation-${r.reference}`" :row-class="(r) => (r.status === 'CANCELLED' ? 'opacity-70' : '')">
            <template #cell-reference="{ row: r }"><span class="font-extrabold tracking-[0.1em] text-primary-900">{{ r.reference }}</span></template>
            <template #cell-packageName="{ row: r }"><span class="font-semibold">{{ r.packageName }}</span></template>
            <template #cell-booths="{ row: r }">
              <span v-if="r.boothCodes.length" class="text-primary-800">{{ $t('booth.picked', { codes: r.boothCodes.join(', ') }) }}</span>
              <span v-else-if="r.boothsIncluded > 0 && r.status !== 'CANCELLED'" class="text-amber-700">{{ $t('exhibitor.boothsPending') }}</span>
              <span v-else>—</span>
            </template>
            <template #cell-status="{ row: r }"><span class="rounded-full px-2 py-0.5 text-[11px] font-bold" :class="statusCls(r.status)">{{ $t(`admin.reservations.status.${r.status}`) }}</span></template>
            <template #cell-payment="{ row: r }">
              <!-- A package the team granted has no amount and no payments to show. -->
              <span v-if="r.complimentary" data-testid="complimentary">{{ $t('exhibitor.complimentary') }}</span>
              <span v-else>{{ $t('exhibitor.paidOf', { paid: money(r.amountPaid), total: money(r.amount) }) }}</span>
            </template>
            <template #cell-actions="{ row: r }">
              <!-- A cancelled reservation has nothing left to pay or pick. -->
              <router-link v-if="r.status !== 'CANCELLED'" :to="`/reserve/${r.reference}?email=${encodeURIComponent(r.email)}`" class="text-sm font-semibold text-primary-700 hover:underline">{{ r.status === 'PAID' ? $t('exhibitor.viewReservation') : $t('exhibitor.payBalance') }}</router-link>
            </template>
          </DataTable>
        </section>

        <!-- Waiting for the company admin's approval: the company's details are shown, nothing can be changed. -->
        <p v-if="readOnly" class="rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900" data-testid="read-only-notice">{{ tr("You can view the company's details. Editing opens once the company's admin approves your request.") }}</p>

        <fieldset :disabled="readOnly" class="min-w-0 space-y-6" data-testid="company-editable">
        <!-- Logo -->
        <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6" data-testid="logo-section">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 class="text-lg font-bold">{{ $t('exhibitor.logoTitle') }}</h2>
              <p class="text-sm text-gray-600">{{ $t('exhibitor.logoHint') }}</p>
            </div>
            <label class="cursor-pointer rounded-full bg-primary-600 px-4 py-2 text-sm font-bold text-white hover:bg-primary-700">
              {{ logo ? $t('exhibitor.replaceLogo') : $t('exhibitor.uploadLogo') }}
              <input type="file" accept="image/*" class="sr-only" data-testid="logo-input" :disabled="busy" @change="onPick($event, 'LOGO')" />
            </label>
          </div>
          <div v-if="logos.length" class="mt-4 flex flex-wrap gap-3">
            <MediaTile v-for="m in logos" :key="m.id" :item="m" :busy="busy" @remove="remove" />
          </div>
        </section>

        <!-- Profile -->
        <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6" data-testid="profile-section">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 class="text-lg font-bold">{{ $t('exhibitor.profileTitle') }}</h2>
              <p class="text-sm text-gray-600">{{ $t('exhibitor.profileHint') }}</p>
            </div>
            <!-- The form opens in a pop-up (docs/BOUNDARIES.md, rule 4); the page keeps the summary. -->
            <PopUpForm :label="$t('common.edit')" :title="$t('exhibitor.profileTitle')" testid="profile-edit" button-class="rounded-full bg-primary-600 px-4 py-2 text-sm font-bold text-white hover:bg-primary-700 disabled:opacity-50" :disabled="busy" :closeable="!busy" @open="openProfile" @close="profileError = ''">
              <template #default="{ close }">
          <form class="grid gap-4 sm:grid-cols-2" @submit.prevent="saveProfile(close)">
            <label class="block text-sm sm:col-span-2"><span class="font-semibold">{{ $t('exhibitor.fields.name') }}</span><input v-model="form.name" required type="text" class="input" data-testid="name" /></label>
            <label class="block text-sm"><span class="font-semibold">{{ $t('exhibitor.fields.type') }}</span>
              <select v-model="form.type" class="input">
                <option v-for="tp in ORGANIZATION_TYPES" :key="tp" :value="tp">{{ $t(`exhibitor.types.${tp}`) }}</option>
              </select>
            </label>
            <label class="block text-sm"><span class="font-semibold">{{ $t('exhibitor.fields.phone') }}</span><input v-model="form.phone" type="tel" class="input" placeholder="09xx xxx xxx" /></label>
            <label class="block text-sm sm:col-span-2"><span class="font-semibold">{{ $t('exhibitor.fields.description') }}</span><textarea v-model="form.description" rows="4" class="input" data-testid="description" :placeholder="$t('exhibitor.fields.descriptionHint')"></textarea></label>
            <label class="block text-sm"><span class="font-semibold">{{ $t('exhibitor.fields.email') }}</span><input v-model="form.email" type="email" class="input" /></label>
            <label class="block text-sm"><span class="font-semibold">{{ $t('exhibitor.fields.website') }}</span><input v-model="form.website" type="url" class="input" placeholder="https://" /></label>
            <label class="block text-sm"><span class="font-semibold">{{ $t('exhibitor.fields.address') }}</span><input v-model="form.address" type="text" class="input" /></label>
            <label class="block text-sm"><span class="font-semibold">{{ $t('exhibitor.fields.city') }}</span><input v-model="form.city" type="text" class="input" /></label>
            <label class="block text-sm"><span class="font-semibold">{{ tr('Country') }}</span><input v-model="form.country" type="text" class="input" data-testid="country" /></label>
            <div class="text-sm sm:col-span-2">
              <span class="font-semibold">{{ tr('Location on the map') }}</span>
              <OsmMapPicker
                :model-value="form.latitude != null && form.longitude != null ? { lat: form.latitude, lng: form.longitude } : null"
                height="220px"
                @update:latitude="(v) => (form.latitude = v)"
                @update:longitude="(v) => (form.longitude = v)"
              />
            </div>
            <!-- What our team vouches for: a change here goes back to them for review. -->
            <fieldset class="grid gap-4 rounded-xl border border-gray-200 p-4 sm:col-span-2 sm:grid-cols-2" data-testid="registration-fields">
              <legend class="px-1 text-sm font-bold">{{ tr('Registration details') }}</legend>
              <p class="text-xs text-gray-600 sm:col-span-2">{{ tr('When you change the company name, its kind or one of these numbers, our team is asked to review and approve it again.') }}</p>
              <label class="block text-sm"><span class="font-semibold">{{ tr('Registration number') }}</span><input v-model="form.registrationNumber" type="text" class="input" data-testid="registration-number" /></label>
              <label class="block text-sm"><span class="font-semibold">{{ tr('Business registration number') }}</span><input v-model="form.businessRegistrationNumber" type="text" class="input" data-testid="business-registration-number" /></label>
              <label class="block text-sm"><span class="font-semibold">{{ tr('Business licence number') }}</span><input v-model="form.licenseNumber" type="text" class="input" data-testid="license-number" /></label>
              <label class="block text-sm"><span class="font-semibold">{{ tr('VAT number') }}</span><input v-model="form.vatNumber" type="text" class="input" data-testid="vat-number" /></label>
              <p class="text-xs text-gray-600 sm:col-span-2">{{ tr('The TIN and the documents are changed in their own sections of this page.') }}</p>
            </fieldset>
            <label class="block text-sm"><span class="font-semibold">Facebook</span><input v-model="form.facebookUrl" type="url" class="input" placeholder="https://facebook.com/…" /></label>
            <label class="block text-sm"><span class="font-semibold">Instagram</span><input v-model="form.instagramUrl" type="url" class="input" placeholder="https://instagram.com/…" /></label>
            <label class="block text-sm"><span class="font-semibold">LinkedIn</span><input v-model="form.linkedinUrl" type="url" class="input" placeholder="https://linkedin.com/company/…" /></label>
            <label class="block text-sm"><span class="font-semibold">X (Twitter)</span><input v-model="form.twitterUrl" type="url" class="input" placeholder="https://x.com/…" /></label>
            <label class="block text-sm"><span class="font-semibold">YouTube</span><input v-model="form.youtubeUrl" type="url" class="input" placeholder="https://youtube.com/@…" /></label>
            <label class="block text-sm"><span class="font-semibold">Telegram</span><input v-model="form.telegramUrl" type="url" class="input" placeholder="https://t.me/…" /></label>
            <!-- A failure stays in the pop-up it happened in (rule 5). -->
            <p v-if="profileError" class="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 sm:col-span-2" role="alert" data-testid="profile-error">{{ profileError }}</p>
            <div class="sm:col-span-2">
              <button type="submit" :disabled="busy" class="rounded-full bg-primary-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-primary-700 disabled:opacity-50" data-testid="save-profile">{{ busy ? $t('exhibitor.saving') : $t('exhibitor.saveProfile') }}</button>
            </div>
          </form>
              </template>
            </PopUpForm>
          </div>
          <dl class="mt-4 grid gap-3 text-sm sm:grid-cols-2" data-testid="profile-summary">
            <div v-for="row in profileSummary" :key="row.key">
              <dt class="font-semibold">{{ row.label }}</dt>
              <dd class="break-words text-gray-600">{{ row.value }}</dd>
            </div>
          </dl>
        </section>

        <!-- The company's TIN: check it on eTrade, change it, take documents from eTrade. -->
        <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6" data-testid="tin-section">
          <CompanyTinPanel :organization-id="org.id" @changed="refreshOrg" />
        </section>

        <!-- The company's registration documents and how their review stands. -->
        <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6" data-testid="documents-section">
          <CompanyDocumentsPanel :organization="org" @updated="(o) => (org = o)" />
        </section>

        <!-- Gallery -->
        <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6" data-testid="gallery-section">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 class="text-lg font-bold">{{ $t('exhibitor.galleryTitle') }}</h2>
              <p class="text-sm text-gray-600">{{ $t('exhibitor.galleryHint') }}</p>
            </div>
            <div class="flex flex-wrap gap-2">
              <label class="cursor-pointer rounded-full border border-primary-600 px-4 py-2 text-sm font-bold text-primary-700 hover:bg-primary-50">
                {{ $t('exhibitor.addPhotos') }}
                <input type="file" accept="image/*" multiple class="sr-only" data-testid="photo-input" :disabled="busy" @change="onPick($event, 'IMAGE')" />
              </label>
              <label class="cursor-pointer rounded-full border border-primary-600 px-4 py-2 text-sm font-bold text-primary-700 hover:bg-primary-50">
                {{ $t('exhibitor.addVideo') }}
                <input type="file" accept="video/*" class="sr-only" data-testid="video-input" :disabled="busy" @change="onPick($event, 'VIDEO')" />
              </label>
            </div>
          </div>
          <p v-if="!gallery.length" class="mt-4 rounded-xl bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">{{ $t('exhibitor.galleryEmpty') }}</p>
          <div v-else class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <MediaTile v-for="m in gallery" :key="m.id" :item="m" :busy="busy" @remove="remove" />
          </div>
        </section>

        </fieldset>

        <p class="text-center text-xs text-gray-500">{{ $t('exhibitor.reviewNote') }}</p>
      </template>
    </div>
  </WorkspaceLayout>
</template>

<script setup>
import { sponsorTierLabel } from '@/shared/publicLabels'
import { companyPath } from '@/shared/publicPaths'
import { confirmDialog } from '@/shared/dialogs'
import { computed, defineComponent, h, onMounted, ref } from 'vue'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import PopUpForm from '@/shared/components/PopUpForm.vue'
import CompanyTinPanel from '@/features/workspace/components/CompanyTinPanel.vue'
import CompanyDocumentsPanel from '@/features/workspace/components/CompanyDocumentsPanel.vue'
import { OsmMapPicker } from '@/shared/components'
import DataTable from '@/shared/components/DataTable.vue'
import { tr } from '@/i18n/autoText'
import { useI18n } from 'vue-i18n'
import { exhibitorApi, ORGANIZATION_TYPES } from '../api/exhibitor.api'
import { reservationApi } from '@/features/reservation/api/reservation.api'
import { mediaUrl } from '@/shared/api/client'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

const { t } = useI18n()

/** A user whose request to join the company is pending sees it but cannot change it. */
const readOnly = computed(() => !!pendingJoinRequest.value)
const loading = ref(true)
const busy = ref(false)
const org = ref(null)
const reservations = ref([])
const sponsorships = ref([])
const notice = ref('')
const error = ref('')
const form = ref(emptyForm())
/** A failed save of the profile form: shown inside its pop-up, not in the page banner. */
const profileError = ref('')

// `value` is what a column is sorted by when that is not the field itself.
const sponsorshipColumns = computed(() => [
  { key: 'sponsorshipName', label: tr('Sponsorship') },
  { key: 'status', label: tr('Status'), value: (s) => t(`exhibitor.sponsorshipStatus.${s.status}`) },
  { key: 'period', label: tr('Dates'), value: (s) => s.startDate || '' }
])
const reservationColumns = computed(() => [
  { key: 'reference', label: tr('Reference'), nowrap: true },
  { key: 'packageName', label: tr('Package') },
  { key: 'booths', label: tr('Booth'), value: (r) => r.boothCodes.join(', ') },
  { key: 'status', label: tr('Status'), value: (r) => t(`admin.reservations.status.${r.status}`) },
  { key: 'payment', label: tr('Payment'), value: (r) => Number(r.amountPaid ?? 0) },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

function emptyForm() {
  return { name: '', type: 'SUPPLIER', description: '', email: '', website: '', address: '', city: '', phone: '', facebookUrl: '', instagramUrl: '', linkedinUrl: '', youtubeUrl: '', twitterUrl: '', telegramUrl: '', country: '', latitude: null, longitude: null, registrationNumber: '', businessRegistrationNumber: '', licenseNumber: '', vatNumber: '' }
}

const media = computed(() => org.value?.media || [])
const logos = computed(() => media.value.filter((m) => m.mediaKind === 'LOGO'))
const logo = computed(() => logos.value.find((m) => m.reviewStatus === 'APPROVED') || logos.value[0] || null)
const gallery = computed(() => media.value.filter((m) => m.mediaKind !== 'LOGO'))

/** One tile for a logo, photo or video, with its review state. */
const MediaTile = defineComponent({
  props: { item: { type: Object, required: true }, busy: Boolean },
  emits: ['remove'],
  setup(props, { emit }) {
    const { t: tt } = useI18n()
    const chip = (s) =>
      s === 'APPROVED' ? 'bg-green-100 text-green-800' : s === 'REJECTED' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
    return () =>
      h('div', { class: 'relative overflow-hidden rounded-xl border border-gray-200 bg-gray-50', 'data-testid': `media-${props.item.id}` }, [
        props.item.mediaKind === 'VIDEO'
          ? h('video', { src: mediaUrl(props.item.url), class: 'aspect-video w-full object-cover', muted: true, playsinline: true, controls: true })
          : h('img', { src: mediaUrl(props.item.url), alt: props.item.caption || '', class: props.item.mediaKind === 'LOGO' ? 'h-28 w-40 object-contain p-2' : 'aspect-video w-full object-cover' }),
        h('span', { class: `absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${chip(props.item.reviewStatus)}`, 'data-testid': 'review-chip' }, tt(`exhibitor.review.${props.item.reviewStatus || 'APPROVED'}`)),
        h('button', { type: 'button', class: 'absolute right-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-red-700 hover:bg-white', disabled: props.busy, 'aria-label': tt('exhibitor.remove'), onClick: () => emit('remove', props.item) }, tt('exhibitor.remove')),
        props.item.reviewStatus === 'REJECTED' && props.item.reviewNote
          ? h('p', { class: 'px-2 py-1 text-[11px] text-red-700' }, props.item.reviewNote)
          : null
      ])
  }
})

function fill(o) {
  const phone = o.phoneNumbers && o.phoneNumbers.length ? o.phoneNumbers[0].number || '' : ''
  form.value = {
    name: o.name || '',
    type: o.type || 'SUPPLIER',
    description: o.description || '',
    email: o.email || '',
    website: o.website || '',
    address: o.address || '',
    city: o.city || '',
    phone,
    facebookUrl: o.facebookUrl || '',
    instagramUrl: o.instagramUrl || '',
    linkedinUrl: o.linkedinUrl || '',
    twitterUrl: o.twitterUrl || '',
    youtubeUrl: o.youtubeUrl || '',
    telegramUrl: o.telegramUrl || '',
    country: o.country || '',
    latitude: o.latitude ?? null,
    longitude: o.longitude ?? null,
    registrationNumber: o.registrationNumber || '',
    businessRegistrationNumber: o.businessRegistrationNumber || '',
    licenseNumber: o.licenseNumber || '',
    vatNumber: o.vatNumber || ''
  }
}

/** The company again, quietly: a panel changed it (its TIN, a document from eTrade). */
async function refreshOrg() {
  try {
    const fresh = await exhibitorApi.myOrganization()
    if (fresh) org.value = fresh
  } catch {
    // The page keeps what it shows; the panel already said what happened.
  }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [o, rs, apps] = await Promise.all([
      exhibitorApi.myOrganization(),
      reservationApi.mine().catch(() => []),
      // Not every portal user may read applications; the page works without them.
      Promise.resolve().then(() => exhibitorApi.mySponsorships()).catch(() => [])
    ])
    org.value = o
    // Open reservations first, cancelled ones last; newest first within each (server order).
    reservations.value = [...(rs || [])].sort((a, b) => Number(a.status === 'CANCELLED') - Number(b.status === 'CANCELLED'))
    sponsorships.value = (apps || []).filter((a) => a.status === 'APPROVED' || a.status === 'PENDING')
    if (o) fill(o)
  } catch (e) {
    error.value = e?.response?.data?.message || e?.message || t('exhibitor.loadFailed')
  } finally {
    loading.value = false
  }
}

function flash(msg) {
  notice.value = msg
  error.value = ''
  setTimeout(() => {
    if (notice.value === msg) notice.value = ''
  }, 4000)
}
function fail(e) {
  error.value = e?.response?.data?.message || e?.message || t('exhibitor.failed')
  notice.value = ''
}

/** What the page shows of the saved profile; the form itself is in the pop-up. */
const profileSummary = computed(() => {
  const o = org.value
  if (!o) return []
  const phone = o.phoneNumbers && o.phoneNumbers.length ? o.phoneNumbers[0].number || '' : ''
  return [
    { key: 'name', label: t('exhibitor.fields.name'), value: o.name },
    { key: 'type', label: t('exhibitor.fields.type'), value: o.type ? t(`exhibitor.types.${o.type}`) : '' },
    { key: 'phone', label: t('exhibitor.fields.phone'), value: phone },
    { key: 'email', label: t('exhibitor.fields.email'), value: o.email },
    { key: 'website', label: t('exhibitor.fields.website'), value: o.website },
    { key: 'address', label: t('exhibitor.fields.address'), value: o.address },
    { key: 'city', label: t('exhibitor.fields.city'), value: o.city },
    { key: 'country', label: tr('Country'), value: o.country },
    { key: 'registrationNumber', label: tr('Registration number'), value: o.registrationNumber },
    { key: 'businessRegistrationNumber', label: tr('Business registration number'), value: o.businessRegistrationNumber },
    { key: 'licenseNumber', label: tr('Business licence number'), value: o.licenseNumber },
    { key: 'vatNumber', label: tr('VAT number'), value: o.vatNumber },
    { key: 'facebookUrl', label: 'Facebook', value: o.facebookUrl },
    { key: 'instagramUrl', label: 'Instagram', value: o.instagramUrl },
    { key: 'linkedinUrl', label: 'LinkedIn', value: o.linkedinUrl },
    { key: 'twitterUrl', label: 'X (Twitter)', value: o.twitterUrl },
    { key: 'youtubeUrl', label: 'YouTube', value: o.youtubeUrl },
    { key: 'telegramUrl', label: 'Telegram', value: o.telegramUrl },
    { key: 'description', label: t('exhibitor.fields.description'), value: o.description }
  ].filter((r) => r.value)
})

/** Opening the form starts from what is saved, not from an edit that was closed unsaved. */
function openProfile() {
  profileError.value = ''
  if (org.value) fill(org.value)
}

async function saveProfile(close) {
  busy.value = true
  profileError.value = ''
  try {
    const f = form.value
    const body = {
      name: f.name.trim(),
      type: f.type,
      description: f.description.trim(),
      email: f.email.trim(),
      website: f.website.trim(),
      address: f.address.trim(),
      city: f.city.trim(),
      facebookUrl: f.facebookUrl.trim(),
      instagramUrl: f.instagramUrl.trim(),
      linkedinUrl: f.linkedinUrl.trim(),
      youtubeUrl: f.youtubeUrl.trim(),
      twitterUrl: f.twitterUrl.trim(),
      telegramUrl: f.telegramUrl.trim(),
      country: f.country.trim(),
      latitude: f.latitude ?? undefined,
      longitude: f.longitude ?? undefined,
      // Never an empty one: the server keeps registration numbers unique.
      registrationNumber: f.registrationNumber.trim() || undefined,
      businessRegistrationNumber: f.businessRegistrationNumber.trim(),
      licenseNumber: f.licenseNumber.trim(),
      vatNumber: f.vatNumber.trim(),
      phoneNumbers: f.phone.trim() ? [{ countryCode: '+251', number: f.phone.trim() }] : []
    }
    org.value = await exhibitorApi.updateProfile(org.value.id, body)
    fill(org.value)
    flash(t('exhibitor.profileSaved'))
    if (typeof close === 'function') close()
  } catch (e) {
    profileError.value = e?.response?.data?.message || e?.message || t('exhibitor.failed')
    notice.value = ''
  } finally {
    busy.value = false
  }
}

async function onPick(event, kind) {
  const files = Array.from(event.target.files || [])
  event.target.value = ''
  if (!files.length) return
  busy.value = true
  try {
    org.value = await exhibitorApi.upload(org.value.id, files, kind)
    flash(t('exhibitor.uploaded', { n: files.length }))
  } catch (e) {
    fail(e)
  } finally {
    busy.value = false
  }
}

async function remove(item) {
  if (!(await confirmDialog(t('exhibitor.removeConfirm')))) return
  busy.value = true
  try {
    org.value = await exhibitorApi.remove(org.value.id, item.id)
    flash(t('exhibitor.removed'))
  } catch (e) {
    fail(e)
  } finally {
    busy.value = false
  }
}

function day(v) {
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}
function money(v) {
  const n = Number(v)
  return Number.isNaN(n) ? '—' : n.toLocaleString(undefined, { maximumFractionDigits: 0 }) + ' ETB'
}
function statusCls(s) {
  if (s === 'PAID') return 'bg-green-100 text-green-800'
  if (s === 'DEPOSIT_PAID' || s === 'SIGNED') return 'bg-blue-100 text-blue-800'
  if (s === 'CANCELLED') return 'bg-gray-100 text-gray-600'
  return 'bg-gold-400 text-primary-950'
}

onMounted(load)
</script>

<style scoped>
.input {
  @apply mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500;
}
</style>
