<template>
  <AdminLayout>
    <div class="space-y-6">
      <ExpoWorkspaceBar current="/admin/sponsorship-reservations" />
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="text-2xl sm:text-3xl font-bold text-admin-fg">{{ $t('admin.reservations.title') }}</h1>
          <p class="mt-2 max-w-3xl text-sm text-admin-subtle">{{ $t('admin.reservations.subtitle') }}</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="rounded-lg bg-gold-400 px-3 py-2 text-xs font-semibold text-primary-950 hover:bg-gold-500" data-testid="new-reservation" @click="openCreate">{{ $t('admin.reservations.newReservation') }}</button>
          <button type="button" :class="['rounded-lg px-3 py-2 text-xs font-semibold', tab === 'pipeline' ? 'bg-admin-nav text-white' : 'border border-admin-line/20 text-admin-muted hover:bg-admin-sunken/60']" @click="tab = 'pipeline'">{{ $t('admin.reservations.tabPipeline') }}</button>
          <button type="button" :class="['rounded-lg px-3 py-2 text-xs font-semibold', tab === 'map' ? 'bg-admin-nav text-white' : 'border border-admin-line/20 text-admin-muted hover:bg-admin-sunken/60']" data-testid="tab-map" @click="openMap">{{ $t('admin.reservations.tabMap') }}</button>
          <button type="button" :class="['rounded-lg px-3 py-2 text-xs font-semibold', tab === 'uploads' ? 'bg-admin-nav text-white' : 'border border-admin-line/20 text-admin-muted hover:bg-admin-sunken/60']" data-testid="tab-uploads" @click="openUploads">{{ $t('admin.reservations.tabUploads') }}<span v-if="pendingMedia.length" class="ml-1 rounded-full bg-gold-400 px-1.5 text-[10px] text-primary-950">{{ pendingMedia.length }}</span></button>
          <button type="button" data-testid="copy-public-form-link" class="rounded-lg border border-admin-line/20 px-3 py-2 text-xs font-semibold text-admin-muted hover:bg-admin-sunken/60" @click="copyPublicFormLink">{{ publicFormLinkCopied ? $t('admin.publicForm.copied') : $t('admin.publicForm.copy') }}</button>
          <button type="button" class="rounded-lg border border-admin-line/20 px-3 py-2 text-xs font-semibold text-admin-muted hover:bg-admin-sunken/60 disabled:opacity-50" :disabled="busyId === 'link'" :title="$t('admin.reservations.relinkHint')" data-testid="relink" @click="linkAll">{{ busyId === 'link' ? $t('admin.reservations.relinking') : $t('admin.reservations.relink') }}</button>
        </div>
      </div>

      <!-- Exhibitor uploads waiting for review -->
      <div v-if="tab === 'uploads'" class="space-y-3" data-testid="uploads-panel">
        <p class="text-sm text-admin-subtle">{{ $t('admin.reservations.uploadsHint') }}</p>
        <p v-if="!pendingMedia.length" class="rounded-lg border border-admin-line/10 bg-admin-surface px-4 py-6 text-center text-sm text-admin-subtle">{{ $t('admin.reservations.noUploads') }}</p>
        <div v-else class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div v-for="m in pendingMedia" :key="m.id" class="rounded-lg border border-admin-line/10 bg-admin-surface p-3" :data-testid="`upload-${m.id}`">
            <div class="aspect-video overflow-hidden rounded bg-admin-sunken/60">
              <video v-if="m.mediaKind === 'VIDEO'" :src="mediaUrl(m.url)" class="h-full w-full object-cover" muted playsinline controls></video>
              <img v-else :src="mediaUrl(m.url)" :alt="m.organizationName || ''" class="h-full w-full object-contain" />
            </div>
            <p class="mt-2 text-sm font-semibold text-admin-fg">{{ m.organizationName }}</p>
            <p class="text-[11px] text-admin-subtle">{{ $t(`admin.reservations.mediaKind.${m.mediaKind}`) }} · {{ formatDate(m.createdAt) }}</p>
            <input v-model="reviewNotes[m.id]" type="text" :placeholder="$t('admin.reservations.rejectReason')" class="mt-2 w-full rounded-lg border border-admin-line/20 px-2 py-1 text-xs text-admin-fg" />
            <div class="mt-2 flex gap-2 text-xs">
              <button type="button" class="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700" :disabled="busyId === m.id" :data-testid="`approve-${m.id}`" @click="review(m, 'APPROVED')">{{ $t('admin.reservations.approve') }}</button>
              <button type="button" class="rounded-lg border border-red-300 px-3 py-1.5 font-semibold text-red-700 hover:bg-red-50" :disabled="busyId === m.id" @click="review(m, 'REJECTED')">{{ $t('admin.reservations.reject') }}</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Floor plan -->
      <div v-if="tab === 'map'" class="grid gap-4 lg:grid-cols-3" data-testid="map-panel">
        <div class="rounded-lg border border-admin-line/10 bg-admin-surface p-4 lg:col-span-2">
          <p class="mb-2 text-xs text-admin-subtle">{{ $t('admin.reservations.mapHint') }}</p>
          <div v-if="booths.length" class="mb-2 flex flex-wrap items-center gap-1 text-[11px]" data-testid="quick-select">
            <span class="text-admin-subtle">{{ $t('admin.reservations.quickSelect') }}</span>
            <button v-for="q in quickSelectors" :key="q.key" type="button" class="rounded-full border border-admin-line/20 px-2 py-0.5 font-semibold text-admin-fg hover:bg-admin-sunken/40" :data-testid="`quick-${q.key}`" @click="quickSelect(q)">{{ q.label }}</button>
            <button v-if="adminSel.length" type="button" class="rounded-full bg-admin-sunken/60 px-2 py-0.5 font-semibold text-admin-fg" data-testid="quick-clear" @click="adminSel = []">{{ $t('admin.reservations.clearSelection', { n: adminSel.length }) }}</button>
          </div>
          <BoothMap v-if="booths.length" v-model:selected="adminSel" :booths="booths" admin-pick multi />
          <p v-else class="py-8 text-center text-sm text-admin-subtle">{{ $t('booth.loading') }}</p>
        </div>
        <div class="space-y-3 rounded-lg border border-admin-line/10 bg-admin-surface p-4">
          <div v-if="pipeline && pipeline.booths" class="grid grid-cols-2 gap-2 text-center text-xs">
            <div class="rounded-lg bg-admin-sunken/40 p-2"><p class="text-lg font-bold text-admin-fg">{{ pipeline.booths.AVAILABLE || 0 }}</p>{{ $t('booth.status.AVAILABLE') }}</div>
            <div class="rounded-lg bg-amber-50 p-2"><p class="text-lg font-bold text-amber-800">{{ pipeline.booths.HELD || 0 }}</p>{{ $t('booth.status.HELD') }}</div>
            <div class="rounded-lg bg-gray-100 p-2"><p class="text-lg font-bold text-gray-700">{{ pipeline.booths.SOLD || 0 }}</p>{{ $t('booth.status.SOLD') }}</div>
            <div class="rounded-lg bg-admin-sunken/40 p-2"><p class="text-lg font-bold text-admin-fg">{{ pipeline.booths.BLOCKED || 0 }}</p>{{ $t('booth.status.BLOCKED') }}</div>
          </div>
          <p class="text-xs text-admin-subtle" data-testid="prices-link">{{ $t('admin.settings.movedPrices') }} <router-link to="/admin/settings?tab=expo" class="font-semibold text-admin-nav hover:underline">{{ $t('admin.settings.open') }}</router-link></p>
          <!-- Booths are picked on the plan; editing what is picked happens in a pop-up. -->
          <div v-if="adminSel.length" class="rounded-lg border border-admin-line/10 p-3" data-testid="booth-selection">
            <p class="text-sm font-bold text-admin-fg">{{ adminSel.length > 1 ? $t('admin.reservations.bulkTitle', { n: adminSel.length }) : adminSel[0] }}</p>
            <p v-if="adminSel.length > 1" class="mt-0.5 text-[11px] text-admin-subtle">{{ adminSel.join(', ') }}</p>
            <div class="mt-2 flex gap-2">
              <button type="button" class="rounded-lg bg-admin-nav px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90" data-testid="booth-edit" @click="boothEditorOpen = true">{{ $t('admin.reservations.edit') }}</button>
              <button type="button" class="rounded-lg border border-admin-line/20 px-3 py-1.5 text-xs font-semibold text-admin-fg" @click="adminSel = []">{{ $t('reservation.close') }}</button>
            </div>
          </div>
          <PopUp v-if="boothEditorOpen && adminSel.length" tone="admin" size="sm" :closeable="busyId !== 'bulk'" :close-label="$t('reservation.close')" testid="booth-popup" @close="boothEditorOpen = false">
          <form v-if="adminSel.length > 1" data-testid="bulk-editor" @submit.prevent="applyBulk">
            <p class="text-sm font-bold text-admin-fg">{{ $t('admin.reservations.bulkTitle', { n: adminSel.length }) }}</p>
            <p class="mt-0.5 text-[11px] text-admin-subtle">{{ adminSel.join(', ') }}</p>
            <label class="mt-2 block text-xs text-admin-subtle">{{ $t('admin.reservations.boothStatus') }}
              <select v-model="bulkForm.status" class="mt-1 w-full rounded-lg border border-admin-line/20 px-2 py-1.5 text-sm text-admin-fg" data-testid="bulk-status">
                <option value="">{{ $t('admin.reservations.keep') }}</option>
                <option v-for="st in ['AVAILABLE', 'BLOCKED', 'SOLD']" :key="st" :value="st">{{ $t(`booth.status.${st}`) }}</option>
              </select>
            </label>
            <label class="mt-2 block text-xs text-admin-subtle">{{ $t('admin.reservations.boothType') }}
              <select v-model="bulkForm.boothType" class="mt-1 w-full rounded-lg border border-admin-line/20 px-2 py-1.5 text-sm text-admin-fg" data-testid="bulk-type">
                <option value="">{{ $t('admin.reservations.keep') }}</option>
                <option v-for="ty in ['STANDARD', 'CORNER', 'PREMIUM']" :key="ty" :value="ty">{{ $t(`booth.type.${ty}`) }}</option>
              </select>
            </label>
            <label class="mt-2 block text-xs text-admin-subtle">{{ $t('admin.reservations.boothPrice') }}
              <input v-model="bulkForm.priceEtb" type="number" min="0" step="1000" :placeholder="$t('admin.reservations.keep')" class="mt-1 w-full rounded-lg border border-admin-line/20 px-2 py-1.5 text-sm text-admin-fg" data-testid="bulk-price" />
            </label>
            <div class="mt-2 flex gap-2">
              <button type="submit" :disabled="busyId === 'bulk'" class="rounded-lg bg-admin-nav px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50" data-testid="bulk-apply">{{ $t('admin.reservations.bulkApply') }}</button>
              <button type="button" class="rounded-lg border border-admin-line/20 px-3 py-1.5 text-xs font-semibold text-admin-fg" @click="boothEditorOpen = false">{{ $t('reservation.close') }}</button>
            </div>
            <button v-if="selectedHeldCodes.length" type="button" :disabled="busyId === 'bulk'" class="mt-3 w-full rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50" data-testid="bulk-release" @click="releaseSelected">{{ $t('admin.reservations.releaseHeld', { n: selectedHeldCodes.length }) }}</button>
          </form>
          <div v-else-if="activeBooth" data-testid="booth-editor">
            <p class="text-lg font-bold text-admin-fg">{{ activeBooth.code }} <span class="text-xs font-normal text-admin-subtle">{{ $t('booth.block') }} {{ activeBooth.block }} · {{ activeBooth.sizeSqm }} m²</span></p>
            <p v-if="activeBooth.reservationId" class="text-xs text-admin-muted">{{ $t('admin.reservations.heldBy', { ref: reservationRef(activeBooth.reservationId) }) }}<span v-if="activeBooth.holdExpiresAt"> · {{ $t('admin.reservations.holdUntil', { d: formatDate(activeBooth.holdExpiresAt) }) }}</span></p>
            <label class="mt-2 block text-xs text-admin-subtle">{{ $t('admin.reservations.boothStatus') }}
              <select :value="activeBooth.status" class="mt-1 w-full rounded-lg border border-admin-line/20 px-2 py-1.5 text-sm text-admin-fg" data-testid="booth-status" @change="saveBooth({ status: $event.target.value })">
                <option v-for="s in ['AVAILABLE', 'HELD', 'SOLD', 'BLOCKED']" :key="s" :value="s">{{ $t(`booth.status.${s}`) }}</option>
              </select>
            </label>
            <label class="mt-2 block text-xs text-admin-subtle">{{ $t('admin.reservations.boothType') }}
              <select :value="activeBooth.boothType" class="mt-1 w-full rounded-lg border border-admin-line/20 px-2 py-1.5 text-sm text-admin-fg" @change="saveBooth({ boothType: $event.target.value })">
                <option v-for="s in ['STANDARD', 'CORNER', 'PREMIUM']" :key="s" :value="s">{{ $t(`booth.type.${s}`) }}</option>
              </select>
            </label>
            <label class="mt-2 block text-xs text-admin-subtle">{{ $t('admin.reservations.boothPrice') }}
              <input :value="activeBooth.priceEtb ?? ''" type="number" min="0" step="1000" class="mt-1 w-full rounded-lg border border-admin-line/20 px-2 py-1.5 text-sm text-admin-fg" data-testid="booth-price" @change="saveBooth({ priceEtb: Number($event.target.value) })" />
            </label>
            <label class="mt-2 block text-xs text-admin-subtle">{{ $t('admin.reservations.notes') }}
              <input :value="activeBooth.notes || ''" type="text" class="mt-1 w-full rounded-lg border border-admin-line/20 px-2 py-1.5 text-sm text-admin-fg" @change="saveBooth({ notes: $event.target.value })" />
            </label>
            <button v-if="activeBooth.status === 'HELD'" type="button" :disabled="busyId === activeBooth.code" class="mt-3 w-full rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50" data-testid="booth-release" @click="releaseBooth(activeBooth.code)">{{ $t('admin.reservations.releaseBooth') }}</button>
            <p v-if="activeBooth.status === 'HELD'" class="mt-1 text-[11px] text-admin-subtle">{{ activeBooth.reservationId ? $t('admin.reservations.releaseFromReservation') : $t('admin.reservations.releaseOrphan') }}</p>
          </div>
          <p v-if="boothError" class="mt-2 text-sm text-red-600" role="alert" data-testid="booth-error">{{ boothError }}</p>
          </PopUp>
          <p v-if="!adminSel.length" class="text-sm text-admin-subtle">{{ $t('admin.reservations.pickBooth') }}</p>
        </div>
      </div>

      <!-- Manual reservation -->
      <PopUp v-if="creating" size="xl" :title="$t('admin.reservations.newReservation')" :closeable="!createBusy" :close-label="$t('reservation.close')" testid="create-popup" @close="creating = false">
        <form class="space-y-4" data-testid="create-form" @submit.prevent="submitCreate">
          <p class="text-sm text-gray-600">{{ $t('admin.reservations.newHint') }}</p>
          <div class="grid gap-3 sm:grid-cols-2">
            <label class="block text-xs font-medium text-gray-700 sm:col-span-2">{{ $t('admin.reservations.package') }}
              <select v-model="createForm.sponsorshipId" required class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" data-testid="create-package">
                <option value="" disabled>{{ $t('reservation.choose') }}</option>
                <option v-for="p in packages" :key="p.id" :value="p.id">{{ p.name }} · {{ money(p.basePrice) }} ETB</option>
              </select>
            </label>
            <div class="sm:col-span-2 rounded-lg border border-gray-200 bg-gray-50 p-3" data-testid="org-picker">
              <p class="text-xs font-semibold text-gray-700">{{ $t('admin.reservations.orgTitle') }}</p>
              <p class="text-[11px] text-gray-500">{{ $t('admin.reservations.orgHint') }}</p>
              <div v-if="createForm.organizationId" class="mt-2 flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-sm" data-testid="org-selected">
                <span><span class="font-semibold">{{ createForm.organizationName }}</span><span class="ml-2 text-xs text-gray-500">{{ $t('admin.reservations.orgLinked') }}</span></span>
                <button type="button" class="text-xs text-primary-700 underline" @click="clearOrg">{{ $t('admin.reservations.orgChange') }}</button>
              </div>
              <template v-else>
                <input v-model.trim="orgQuery" type="search" :placeholder="$t('admin.reservations.orgSearch')" class="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" data-testid="org-search" @input="searchOrgs" />
                <ul v-if="orgResults.length" class="mt-1 max-h-40 divide-y divide-gray-100 overflow-y-auto rounded-lg border border-gray-200 bg-white text-sm">
                  <li v-for="o in orgResults" :key="o.id">
                    <button type="button" class="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-primary-50" :data-testid="`org-option-${o.id}`" @click="pickOrg(o)">
                      <span>{{ o.name }}<span v-if="o.city" class="ml-1 text-xs text-gray-500">· {{ o.city }}</span></span>
                      <span class="text-[10px] uppercase text-gray-500">{{ o.status }}</span>
                    </button>
                  </li>
                </ul>
                <p v-else-if="orgQuery.length >= 2 && !orgSearching" class="mt-1 text-[11px] text-gray-500">{{ $t('admin.reservations.orgNone') }}</p>
              </template>
            </div>
            <label class="block text-xs font-medium text-gray-700 sm:col-span-2">{{ $t('reservation.company') }}<input v-model.trim="createForm.company" required type="text" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" data-testid="create-company" /></label>
            <label class="block text-xs font-medium text-gray-700">{{ $t('reservation.contactName') }}<input v-model.trim="createForm.contactName" required type="text" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" data-testid="create-contact" /></label>
            <label class="block text-xs font-medium text-gray-700">{{ $t('reservation.email') }}<input v-model.trim="createForm.email" required type="email" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" data-testid="create-email" /></label>
            <label class="block text-xs font-medium text-gray-700">{{ $t('reservation.phone') }}<input v-model.trim="createForm.phone" type="tel" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
            <label class="block text-xs font-medium text-gray-700">{{ $t('reservation.tin') }}<input v-model.trim="createForm.tin" type="text" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
            <label class="block text-xs font-medium text-gray-700">{{ $t('admin.reservations.stage') }}
              <select v-model="createForm.status" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" data-testid="create-status">
                <option v-for="s in STATUSES.filter((x) => x !== 'CANCELLED')" :key="s" :value="s">{{ $t(`admin.reservations.status.${s}`) }}</option>
              </select>
            </label>
            <label class="block text-xs font-medium text-gray-700">{{ $t('admin.reservations.paid') }} (ETB)<input v-model.number="createForm.amountPaid" type="number" min="0" step="1000" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
            <label class="block text-xs font-medium text-gray-700">{{ $t('admin.reservations.agreedAmount') }}<input v-model.number="createForm.amount" type="number" min="0" step="1000" :placeholder="selectedPackage ? money(selectedPackage.basePrice) : ''" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
            <label class="block text-xs font-medium text-gray-700">{{ $t('admin.reservations.language') }}
              <select v-model="createForm.locale" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"><option value="en">English</option><option value="am">አማርኛ</option></select>
            </label>
            <label class="block text-xs font-medium text-gray-700 sm:col-span-2">{{ $t('admin.reservations.notes') }}<textarea v-model.trim="createForm.adminNotes" rows="2" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"></textarea></label>
          </div>
          <div v-if="selectedPackage && createBoothsIncluded > 0" class="min-w-0 overflow-hidden">
            <p class="text-sm font-medium text-gray-700">{{ $t('booth.pick', { n: createBoothsIncluded }) }}</p>
            <BoothMap v-model:selected="createCodes" :booths="booths" selectable :max-select="createBoothsIncluded" :allowed-types="boothTypesForPackage(selectedPackage.type)" :budget="Number(createForm.amount || selectedPackage.basePrice || 0)" />
            <p v-if="createCodes.length" class="mt-1 text-sm font-semibold text-primary-800">{{ $t('booth.picked', { codes: createCodes.join(', ') }) }}</p>
            <p v-if="createCodes.length" class="text-xs text-gray-600">{{ $t('booth.worth', { sum: money(boothsWorth(booths, createCodes)), budget: money(createForm.amount || selectedPackage.basePrice) }) }}</p>
          </div>
          <label class="flex items-center gap-2 text-sm text-gray-700"><input v-model="createForm.sendEmail" type="checkbox" data-testid="create-send-email" /> {{ $t('admin.reservations.sendEmailNow') }}</label>
          <p v-if="createError" class="text-sm text-red-600" role="alert" data-testid="create-error">{{ createError }}
            <button v-if="createExisting" type="button" class="ml-2 rounded-lg bg-admin-nav px-2 py-1 text-xs font-semibold text-white" data-testid="open-existing" @click="openExisting(createExisting)">{{ $t('admin.reservations.openExisting', { ref: createExisting.existingReference }) }}</button>
          </p>
          <div class="flex justify-end gap-2">
            <button type="button" class="rounded-lg border border-gray-300 px-3 py-2 text-sm" @click="creating = false">{{ $t('reservation.close') }}</button>
            <button type="submit" :disabled="createBusy" class="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50" data-testid="create-save">{{ createBusy ? $t('reservation.submitting') : $t('admin.reservations.createSave') }}</button>
          </div>
        </form>
      </PopUp>

      <!-- Assign booths to a reservation -->
      <PopUp v-if="assigning" size="xl" :title="$t('admin.reservations.assignTitle', { ref: assigning.reference, company: assigning.company })" :close-label="$t('reservation.close')" testid="assign-popup" @close="assigning = null">
        <div>
          <p class="text-sm text-gray-600">{{ $t('booth.pick', { n: assigning.boothsIncluded }) }}</p>
          <div class="my-3 min-w-0 overflow-hidden"><BoothMap v-model:selected="assignCodes" :booths="assignBooths" selectable :max-select="assigning.boothsIncluded" :allowed-types="boothTypesForPackage(assigning.packageType)" :budget="Number(assigning.amount || 0)" /></div>
          <p class="text-sm font-semibold text-primary-800">{{ assignCodes.length ? $t('booth.picked', { codes: assignCodes.join(', ') }) : $t('admin.reservations.noBooths') }}</p>
          <p v-if="assignCodes.length" class="text-xs text-gray-600">{{ $t('booth.worth', { sum: money(boothsWorth(assignBooths, assignCodes)), budget: money(assigning.amount) }) }}</p>
          <p v-if="assignError" class="mt-3 text-sm text-red-600" role="alert" data-testid="assign-error">{{ assignError }}</p>
          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="rounded-lg border border-gray-300 px-3 py-2 text-sm" @click="assigning = null">{{ $t('reservation.close') }}</button>
            <button type="button" class="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white" data-testid="assign-save" @click="saveAssignment">{{ $t('admin.reservations.assignSave') }}</button>
          </div>
        </div>
      </PopUp>

      <div v-if="pipeline && tab === 'pipeline'" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" data-testid="pipeline">
        <div class="rounded-lg border border-admin-line/10 bg-admin-surface p-4">
          <p class="text-xs uppercase tracking-wide text-admin-subtle">{{ $t('admin.reservations.openPipeline') }}</p>
          <p class="mt-1 text-2xl font-bold text-admin-fg">{{ money(pipeline.openValue) }} <span class="text-sm font-normal text-admin-subtle">ETB</span></p>
          <p class="mt-1 text-xs text-admin-subtle">{{ $t('admin.reservations.openCount', { n: pipeline.openCount }) }}</p>
        </div>
        <div class="rounded-lg border border-admin-line/10 bg-admin-surface p-4">
          <p class="text-xs uppercase tracking-wide text-admin-subtle">{{ $t('admin.reservations.collected') }}</p>
          <p class="mt-1 text-2xl font-bold text-emerald-700">{{ money(pipeline.paidValue) }} <span class="text-sm font-normal text-admin-subtle">ETB</span></p>
          <p class="mt-1 text-xs text-admin-subtle">{{ $t('admin.reservations.paidCount', { n: pipeline.byStatus.PAID?.count || 0 }) }}</p>
        </div>
        <div class="rounded-lg border p-4" :class="pipeline.overdueCount ? 'border-red-200 bg-red-50' : 'border-admin-line/10 bg-admin-surface'" data-testid="overdue-card">
          <p class="text-xs uppercase tracking-wide" :class="pipeline.overdueCount ? 'text-red-700' : 'text-admin-subtle'">{{ $t('admin.reservations.overdue') }}</p>
          <p class="mt-1 text-2xl font-bold" :class="pipeline.overdueCount ? 'text-red-700' : 'text-admin-fg'">{{ money(pipeline.overdueValue || 0) }} <span class="text-sm font-normal text-admin-subtle">ETB</span></p>
          <p class="mt-1 text-xs text-admin-subtle">{{ $t('admin.reservations.overdueCount', { n: pipeline.overdueCount || 0 }) }}</p>
        </div>
        <div class="rounded-lg border border-admin-line/10 bg-admin-surface p-4">
          <p class="text-xs uppercase tracking-wide text-admin-subtle">{{ $t('admin.reservations.byStage') }}</p>
          <div class="mt-2 flex flex-wrap gap-2">
            <button v-for="s in STATUSES" :key="s" type="button" :class="['rounded-full px-3 py-1 text-xs font-semibold', statusFilter === s ? 'bg-admin-nav text-white' : statusCls(s)]" @click="setStatus(s)">
              {{ $t(`admin.reservations.status.${s}`) }} · {{ pipeline.byStatus[s]?.count || 0 }}
            </button>
          </div>
        </div>
      </div>

      <p v-if="error" class="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{{ error }}</p>
      <p v-if="notice" class="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{{ notice }}</p>


      <AdminDataTable
        v-if="tab === 'pipeline'"
        :columns="columns"
        :rows="rows"
        :loading="loading"
        :empty-text="$t('admin.reservations.empty')"
        :row-test-id="(r) => `reservation-${r.reference}`"
        :page="page"
        :total-pages="totalPages"
        :total="total"
        min-width="72rem"
        @page="load"
        :searchable="false"
      >
        <template #toolbar><AdminFilterBar v-model="filterValues" :fields="filterFields" :count="total" @apply="reload" /></template>
        <template #cell-reference="{ row }">
          <p class="font-mono text-xs font-semibold text-admin-fg">{{ row.reference }}</p>
          <p class="text-xs text-admin-subtle">{{ formatDate(row.createdAt) }}</p>
          <p v-if="row.source" class="text-[10px] uppercase tracking-wide text-admin-subtle">{{ row.source }}</p>
        </template>
        <template #cell-company="{ row }">
          <p class="font-semibold text-admin-fg">{{ row.company }}</p>
          <router-link v-if="row.organizationId" :to="companyPath(row.organizationId)" class="inline-flex items-center gap-1 text-[11px] text-admin-nav hover:underline" :data-testid="`org-${row.reference}`">{{ row.organizationName || $t('admin.reservations.orgLinked') }}</router-link>
          <button v-else type="button" class="text-[11px] text-amber-700 underline" :disabled="busyId === 'link'" @click="linkAll">{{ $t('admin.reservations.orgMissing') }}</button>
          <p class="text-xs text-admin-muted">{{ row.contactName }}</p>
          <a :href="`mailto:${row.email}`" class="block text-xs text-admin-subtle hover:underline break-all">{{ row.email }}</a>
          <p v-if="row.phone" class="text-xs text-admin-subtle">{{ row.phone }}</p>
        </template>
        <template #cell-packageName="{ row }">
          <p class="font-semibold text-admin-fg">{{ row.packageName }}</p>
          <p class="text-xs text-admin-muted">{{ money(row.amount) }} {{ row.currency }}</p>
          <p class="mt-1 text-xs">
            <span v-if="row.boothCodes && row.boothCodes.length" class="font-mono font-semibold text-admin-fg">{{ row.boothCodes.join(', ') }}</span>
            <span v-else-if="row.boothsIncluded > 0" class="text-amber-700">{{ $t('admin.reservations.noBooths') }}</span>
          </p>
        </template>
        <template #cell-status="{ row }">
          <span class="inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold" :class="statusCls(row.status)">{{ $t(`admin.reservations.status.${row.status}`) }}</span>
          <p v-if="row.overdue" class="mt-1 text-[11px] font-semibold text-red-700" :data-testid="`overdue-${row.reference}`">{{ $t('admin.reservations.overdueSince', { d: formatDate(row.paymentDueAt) }) }}</p>
          <p v-else-if="row.paymentDueAt && row.status !== 'PAID' && row.status !== 'CANCELLED'" class="mt-1 text-[11px] text-admin-subtle">{{ $t('admin.reservations.dueOn', { d: formatDate(row.paymentDueAt) }) }}</p>
          <p v-if="row.organizationId && row.exhibitorInvitedAt" class="mt-1 text-[11px] text-emerald-700">{{ $t('admin.reservations.portalReady') }}</p>
          <p v-if="row.reminderCount" class="text-[11px] text-admin-subtle">{{ $t('admin.reservations.reminders', { n: row.reminderCount }) }}</p>
        </template>
        <template #cell-amountPaid="{ row }">
          <!-- Granted by an admin: no amount, no payments, so say so instead of "0 / 0". -->
          <p v-if="row.complimentary" class="text-xs font-semibold text-admin-fg" data-testid="complimentary">{{ $t('admin.reservations.complimentary') }}</p>
          <template v-else>
            <p class="font-semibold" :class="Number(row.amountPaid) >= Number(row.amount) && Number(row.amount) > 0 ? 'text-emerald-700' : 'text-admin-fg'">{{ money(row.amountPaid) }}</p>
            <p class="text-[11px] text-admin-subtle">/ {{ money(row.amount) }}</p>
          </template>
        </template>
        <template #cell-assignedTo="{ row }"><span class="text-admin-fg">{{ row.assignedTo || '—' }}</span></template>
        <template #cell-actions="{ row }">
          <div class="flex flex-wrap justify-end gap-2">
            <button type="button" class="rounded-lg bg-admin-nav px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90" :data-testid="`edit-${row.reference}`" @click="openEdit(row)">{{ $t('admin.reservations.edit') }}</button>
          </div>
        </template>
      </AdminDataTable>

      <!-- Edit one reservation: stage, money, owner, notes, and the actions on it -->
      <div v-if="editing" class="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" @click.self="editing = null">
        <form class="max-h-full w-full max-w-2xl space-y-4 overflow-y-auto rounded-xl bg-white p-5 text-gray-900" data-testid="edit-form" @submit.prevent="saveEdit">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="font-mono text-xs font-semibold text-gray-500">{{ editing.reference }}</p>
              <p class="text-lg font-bold">{{ editing.company }}</p>
              <p class="text-sm text-gray-600">{{ editing.packageName }} · {{ money(editing.amount) }} {{ editing.currency }}</p>
            </div>
            <button type="button" class="text-sm text-gray-500 hover:text-gray-900" @click="editing = null">{{ $t('reservation.close') }}</button>
          </div>

          <!-- What was submitted: read-only, so nothing here is edited by accident -->
          <dl class="grid grid-cols-1 gap-x-4 gap-y-2 rounded-lg bg-gray-50 p-3 text-sm sm:grid-cols-2" data-testid="edit-summary">
            <div><dt class="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{{ $t('admin.reservations.detail.contact') }}</dt><dd class="font-medium text-gray-900">{{ editing.contactName || '—' }}</dd></div>
            <div><dt class="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{{ $t('admin.reservations.detail.email') }}</dt><dd class="break-all"><a :href="`mailto:${editing.email}`" class="text-primary-700 underline">{{ editing.email }}</a></dd></div>
            <div><dt class="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{{ $t('admin.reservations.detail.phone') }}</dt><dd>{{ editing.phone || '—' }}</dd></div>
            <div><dt class="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{{ $t('admin.reservations.detail.tin') }}</dt><dd>{{ editing.tin || '—' }}</dd></div>
            <div><dt class="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{{ $t('admin.reservations.detail.organization') }}</dt><dd><router-link v-if="editing.organizationId" :to="`/admin/organizations?view=${editing.organizationId}`" class="text-primary-700 underline">{{ editing.organizationName || editing.company }}</router-link><span v-else>—</span></dd></div>
            <div><dt class="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{{ $t('admin.reservations.detail.booths') }}</dt><dd class="flex flex-wrap items-center gap-2">{{ editing.boothCodes && editing.boothCodes.length ? editing.boothCodes.join(', ') : $t('admin.reservations.noBooths') }} <span class="text-gray-500">· {{ $t('admin.reservations.detail.included', { n: editing.boothsIncluded }) }}</span><button v-if="editing.boothsIncluded > 0 && editing.status !== 'CANCELLED'" type="button" class="rounded-md border border-primary-300 px-2 py-0.5 text-[11px] font-semibold text-primary-700 hover:bg-primary-50" :data-testid="`change-booths-${editing.reference}`" @click="openAssign(editing)">{{ $t('admin.reservations.assign') }}</button></dd></div>
            <div><dt class="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{{ $t('admin.reservations.detail.created') }}</dt><dd>{{ formatDate(editing.createdAt) }} <span class="text-gray-500">· {{ editing.source || 'web' }} · {{ (editing.locale || 'en').toUpperCase() }}</span></dd></div>
            <div><dt class="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{{ $t('admin.reservations.detail.milestones') }}</dt><dd class="text-gray-700">
              <span v-if="editing.agreementSentAt">{{ $t('admin.reservations.status.AGREEMENT_SENT') }} {{ formatDate(editing.agreementSentAt) }}</span>
              <span v-if="editing.signedAt"> · {{ $t('admin.reservations.status.SIGNED') }} {{ formatDate(editing.signedAt) }}</span>
              <span v-if="editing.paidAt"> · {{ $t('admin.reservations.status.PAID') }} {{ formatDate(editing.paidAt) }}</span>
              <span v-if="!editing.agreementSentAt && !editing.signedAt && !editing.paidAt">—</span>
            </dd></div>
            <div v-if="editing.message" class="sm:col-span-2"><dt class="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{{ $t('admin.reservations.detail.message') }}</dt><dd class="whitespace-pre-line text-gray-700">{{ editing.message }}</dd></div>
          </dl>

          <div class="grid gap-3 sm:grid-cols-2">
            <label class="block text-xs font-medium text-gray-700">{{ $t('admin.reservations.stage') }}
              <select v-model="editForm.status" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" :data-testid="`status-${editing.reference}`">
                <option v-for="s in STATUSES" :key="s" :value="s">{{ $t(`admin.reservations.status.${s}`) }}</option>
              </select>
            </label>
            <label class="block text-xs font-medium text-gray-700">{{ $t('admin.reservations.paid') }} (ETB)<input v-model.number="editForm.amountPaid" type="number" min="0" step="1000" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" :data-testid="`paid-${editing.reference}`" /></label>
            <label class="block text-xs font-medium text-gray-700">{{ $t('admin.reservations.agreedAmount') }}<input v-model.number="editForm.amount" type="number" min="0" step="1000" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
            <label class="block text-xs font-medium text-gray-700">{{ $t('admin.reservations.paymentDue') }}<input v-model="editForm.paymentDueAt" type="date" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" data-testid="edit-due" /></label>
            <label class="block text-xs font-medium text-gray-700">{{ $t('admin.reservations.owner') }}<input v-model.trim="editForm.assignedTo" type="text" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
            <label class="block text-xs font-medium text-gray-700 sm:col-span-2">{{ $t('admin.reservations.booth') }}<input v-model.trim="editForm.boothPreference" type="text" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
            <label class="block text-xs font-medium text-gray-700 sm:col-span-2">{{ $t('admin.reservations.notes') }}<textarea v-model="editForm.adminNotes" rows="4" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"></textarea></label>
          </div>
          <div class="rounded-lg bg-gray-50 p-3 text-xs text-gray-600">
            <p v-if="editing.message" class="italic">“{{ editing.message }}”</p>
            <p v-if="editing.tin">TIN {{ editing.tin }}</p>
            <p v-if="editing.agreementSentAt">{{ $t('admin.reservations.agreementSentAt', { d: formatDate(editing.agreementSentAt) }) }}</p>
            <p v-if="editing.paidAt">{{ $t('admin.reservations.paidAt', { d: formatDate(editing.paidAt) }) }}</p>
            <p v-if="editing.exhibitorInvitedAt">{{ $t('admin.reservations.exhibitorInvited', { d: formatDate(editing.exhibitorInvitedAt) }) }}</p>
            <p v-if="editing.paymentReminderCount">{{ $t('admin.reservations.paymentReminders', { n: editing.paymentReminderCount }) }}</p>
          </div>
          <div class="flex flex-wrap gap-2 text-xs">
            <button v-if="editing.boothsIncluded > 0 && editing.status !== 'CANCELLED'" type="button" class="rounded-lg border border-gray-300 px-3 py-1.5 font-semibold text-gray-700 hover:bg-gray-50" :data-testid="`assign-${editing.reference}`" @click="openAssign(editing)">{{ $t('admin.reservations.assign') }}</button>
            <button type="button" class="rounded-lg border border-gray-300 px-3 py-1.5 font-semibold text-gray-700 hover:bg-gray-50" :disabled="busyId === editing.id" @click="sendAgreement(editing)">{{ $t('admin.reservations.sendAgreement') }}</button>
            <button type="button" class="rounded-lg border border-gray-300 px-3 py-1.5 font-semibold text-gray-700 hover:bg-gray-50" :disabled="busyId === editing.id" :data-testid="`agreement-en-${editing.reference}`" @click="downloadAgreement(editing, 'en')">{{ $t('admin.reservations.agreementEn') }}</button>
            <button type="button" class="rounded-lg border border-gray-300 px-3 py-1.5 font-semibold text-gray-700 hover:bg-gray-50" :disabled="busyId === editing.id" @click="downloadAgreement(editing, 'am')">{{ $t('admin.reservations.agreementAm') }}</button>
            <button type="button" class="rounded-lg border border-gray-300 px-3 py-1.5 font-semibold text-gray-700 hover:bg-gray-50" :disabled="busyId === editing.id || editing.status === 'PAID' || editing.status === 'CANCELLED'" @click="remind(editing)">{{ $t('admin.reservations.remind') }}</button>
            <button v-if="editing.status === 'PAID' || editing.status === 'DEPOSIT_PAID'" type="button" class="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700" :disabled="busyId === editing.id" :data-testid="`exhibitor-${editing.reference}`" @click="exhibitorAccount(editing)">{{ editing.organizationId && editing.exhibitorInvitedAt ? $t('admin.reservations.reinviteExhibitor') : $t('admin.reservations.createExhibitor') }}</button>
          </div>
          <p v-if="editError" class="text-sm text-red-600" role="alert" data-testid="edit-error">{{ editError }}</p>
          <div class="flex justify-end gap-2">
            <button type="button" class="rounded-lg border border-gray-300 px-3 py-2 text-sm" @click="editing = null">{{ $t('reservation.close') }}</button>
            <button type="submit" :disabled="busyId === editing.id" class="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50" data-testid="edit-save">{{ $t('admin.reservations.save') }}</button>
          </div>
        </form>
      </div>
    </div>
  </AdminLayout>
</template>

<script setup>
import { companyPath } from '@/shared/publicPaths'
import { notify } from '@/shared/dialogs'
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AdminLayout from '../components/AdminLayout.vue'
import PopUp from '@/shared/components/PopUp.vue'
import AdminFilterBar from '../components/AdminFilterBar.vue'
import BoothMap from '@/features/reservation/components/BoothMap.vue'
import AdminDataTable from '@/shared/components/DataTable.vue'
import ExpoWorkspaceBar from '../components/ExpoWorkspaceBar.vue'
import { reservationApi, RESERVATION_STATUSES, boothTypesForPackage, boothsForPackage, boothsWorth, existingReservationOf } from '@/features/reservation/api/reservation.api'
import { getActiveSponsorshipPackages } from '@/features/exhibition/api/exhibition.api'
import { exhibitorApi } from '@/features/exhibitor/api/exhibitor.api'
import { adminApi } from '@/features/admin/api/admin.api'
import { mediaUrl } from '@/shared/api/client'
import { useRoute } from 'vue-router'


/**
 * The public form is for the public: the admin does not open it inside the portal, but copies its
 * address to send to a sponsor or a visitor.
 */
const publicFormLinkCopied = ref(false)
async function copyPublicFormLink() {
  const link = `${window.location.origin}/reserve`
  try {
    await navigator.clipboard.writeText(link)
    publicFormLinkCopied.value = true
    setTimeout(() => (publicFormLinkCopied.value = false), 2500)
  } catch {
    notify(link)
  }
}
const { t, locale } = useI18n()
const STATUSES = RESERVATION_STATUSES
const columns = computed(() => [
  { key: 'reference', label: t('admin.reservations.colReference'), nowrap: true },
  { key: 'company', label: t('admin.reservations.colSponsor') },
  { key: 'packageName', label: t('admin.reservations.colPackage') },
  { key: 'status', label: t('admin.reservations.colStage') },
  { key: 'amountPaid', label: t('admin.reservations.colPaid') },
  { key: 'assignedTo', label: t('admin.reservations.colOwner') },
  { key: 'actions', label: t('admin.reservations.colActions'), align: 'right' }
])

const pipeline = ref(null)
const rows = ref([])
const total = ref(0)
const page = ref(0)
const totalPages = ref(0)
const loading = ref(true)
const error = ref('')
const notice = ref('')
const q = ref('')
const statusFilter = ref('')
const busyId = ref('')
const filterFields = computed(() => [
  { key: 'q', type: 'search', placeholder: t('admin.reservations.search') },
  { key: 'status', type: 'select', label: t('admin.filters.stage'), allLabel: t('admin.filters.allStages'), options: STATUSES.map((s) => ({ value: s, label: t(`admin.reservations.status.${s}`) })) }
])
const filterValues = computed({
  get: () => ({ q: q.value, status: statusFilter.value }),
  set: (v) => {
    q.value = v.q || ''
    statusFilter.value = v.status || ''
  }
})

const route = useRoute()
const tab = ref(route.query.tab === 'uploads' ? 'uploads' : 'pipeline')
const pendingMedia = ref([])
const reviewNotes = ref({})

async function loadPendingMedia() {
  try {
    pendingMedia.value = await exhibitorApi.pendingMedia()
  } catch {
    pendingMedia.value = []
  }
}
function openUploads() {
  tab.value = 'uploads'
  loadPendingMedia()
}
async function review(m, status) {
  busyId.value = m.id
  try {
    await exhibitorApi.review(m.organizationId, m.id, status, reviewNotes.value[m.id])
    pendingMedia.value = pendingMedia.value.filter((x) => x.id !== m.id)
    notice.value = t(status === 'APPROVED' ? 'admin.reservations.approved' : 'admin.reservations.rejected', { org: m.organizationName })
  } catch (e) {
    fail(e)
  } finally {
    busyId.value = ''
  }
}
async function exhibitorAccount(row) {
  busyId.value = row.id
  editError.value = ''
  try {
    const updated = await reservationApi.exhibitorAccount(row.id)
    Object.assign(row, updated)
    notice.value = t('admin.reservations.exhibitorInvitedNotice', { email: row.email })
  } catch (e) {
    fail(e)
  } finally {
    busyId.value = ''
  }
}
const booths = ref([])
const assigning = ref(null)
const assignCodes = ref([])
const assignError = ref('')
const assignBooths = computed(() => {
  // Booths this reservation already holds count as pickable for it.
  if (!assigning.value) return booths.value
  return booths.value.map((b) => (b.reservationId === assigning.value.id ? { ...b, status: 'AVAILABLE' } : b))
})

/** Resolves to the failure message, or '' when the booths loaded. */
async function loadBooths() {
  try {
    booths.value = await reservationApi.adminBooths()
    return ''
  } catch (e) {
    return fail(e)
  }
}
async function openMap() {
  tab.value = 'map'
  await loadBooths()
}
/** Prices by booth type, prefilled from the lowest price currently set per type. */
/** Admin selection on the plan: one booth opens the editor, several open the bulk editor. */
const adminSel = ref([])
const boothEditorOpen = ref(false)
const boothError = ref('')
watch(boothEditorOpen, (open) => { if (open) boothError.value = '' })
const activeBooth = computed(() => (adminSel.value.length === 1 ? booths.value.find((x) => x.code === adminSel.value[0]) || null : null))
const bulkForm = ref({ status: '', boothType: '', priceEtb: '' })
const quickSelectors = computed(() => {
  const out = []
  for (const ty of ['STANDARD', 'CORNER', 'PREMIUM']) out.push({ key: ty, label: t(`booth.type.${ty}`), match: (b) => b.boothType === ty })
  for (const st of ['AVAILABLE', 'HELD', 'SOLD', 'BLOCKED']) out.push({ key: st, label: t(`booth.status.${st}`), match: (b) => b.status === st })
  for (const bl of [...new Set(booths.value.map((b) => b.block))].sort()) out.push({ key: `block-${bl}`, label: `${t('booth.block')} ${bl}`, match: (b) => b.block === bl })
  return out
})
function quickSelect(q) {
  adminSel.value = booths.value.filter(q.match).map((b) => b.code)
}
async function applyBulk() {
  const f = bulkForm.value
  const body = { codes: [...adminSel.value] }
  if (f.status) body.status = f.status
  if (f.boothType) body.boothType = f.boothType
  if (f.priceEtb !== '' && f.priceEtb !== null && !Number.isNaN(Number(f.priceEtb))) body.priceEtb = Number(f.priceEtb)
  if (!body.status && !body.boothType && body.priceEtb === undefined) return
  busyId.value = 'bulk'
  boothError.value = ''
  try {
    const updated = await reservationApi.updateBooths(body)
    notice.value = t('admin.reservations.bulkDone', { n: updated.length })
    bulkForm.value = { status: '', boothType: '', priceEtb: '' }
    // A changed status can take a booth away from its reservation: the reservations are read too.
    await Promise.all([loadBooths(), loadPipeline(), body.status ? load(page.value) : null])
  } catch (e) {
    fail(e)
  } finally {
    busyId.value = ''
  }
}
async function saveBooth(body) {
  if (!activeBooth.value) return
  boothError.value = ''
  try {
    const updated = await reservationApi.updateBooth(activeBooth.value.code, body)
    const i = booths.value.findIndex((b) => b.code === updated.code)
    if (i >= 0) booths.value.splice(i, 1, updated)
    loadPipeline()
    // A changed status can take the booth away from its reservation: the reservations are read too.
    if (body.status) load(page.value)
  } catch (e) {
    fail(e)
  }
}
// The held booths among the current selection (the only ones "release" acts on).
const selectedHeldCodes = computed(() => booths.value.filter((b) => adminSel.value.includes(b.code) && b.status === 'HELD').map((b) => b.code))

function mergeBooths(updated) {
  for (const u of updated) {
    const i = booths.value.findIndex((b) => b.code === u.code)
    if (i >= 0) booths.value.splice(i, 1, u)
  }
}

// Free one held booth: it becomes available and is detached from any reservation it was tied to.
async function releaseBooth(code) {
  busyId.value = code
  boothError.value = ''
  try {
    const updated = await reservationApi.releaseBooths([code])
    mergeBooths(updated)
    notice.value = t('admin.reservations.releasedDone', { n: updated.length })
    // A released booth leaves its reservation, so the reservations are read again.
    await Promise.all([loadPipeline(), load(page.value)])
  } catch (e) {
    fail(e)
  } finally {
    busyId.value = ''
  }
}

// Free every held booth in the current selection in one go.
async function releaseSelected() {
  const codes = selectedHeldCodes.value
  if (!codes.length) return
  busyId.value = 'bulk'
  boothError.value = ''
  try {
    const updated = await reservationApi.releaseBooths(codes)
    notice.value = t('admin.reservations.releasedDone', { n: updated.length })
    boothEditorOpen.value = false
    await Promise.all([loadBooths(), loadPipeline(), load(page.value)])
  } catch (e) {
    fail(e)
  } finally {
    busyId.value = ''
  }
}

function reservationRef(id) {
  const r = rows.value.find((x) => x.id === id)
  return r ? `${r.reference} · ${r.company}` : id.slice(0, 8)
}
async function openAssign(row) {
  editError.value = ''
  const loadFailure = await loadBooths()
  assigning.value = row
  assignCodes.value = [...(row.boothCodes || [])]
  // The assign pop-up opens over the edit modal, so a failed booth load is repeated in it.
  assignError.value = loadFailure
}
async function saveAssignment() {
  if (!assigning.value) return
  assignError.value = ''
  try {
    const updated = await reservationApi.assignBooths(assigning.value.id, assignCodes.value)
    const row = rows.value.find((r) => r.id === updated.id)
    if (row) Object.assign(row, updated)
    assigning.value = null
    notice.value = t('admin.reservations.assigned', { codes: (updated.boothCodes || []).join(', ') || '—' })
    loadPipeline()
  } catch (e) {
    fail(e)
  }
}

const creating = ref(false)
const createBusy = ref(false)
const createError = ref('')
const createExisting = ref(null)
/** The organization already has a reservation: close the create dialog and edit that one. */
async function openExisting(x) {
  let row = rows.value.find((r) => r.reference === x.existingReference)
  if (!row) {
    createError.value = ''
    try {
      const res = await reservationApi.list({ q: x.existingReference, page: 0, size: 5 })
      row = (res.content || []).find((r) => r.reference === x.existingReference) || null
    } catch (e) {
      // Stay in the create pop-up so the failure is seen there and the lookup can be retried.
      fail(e)
      return
    }
  }
  creating.value = false
  createExisting.value = null
  if (row) openEdit(row)
}
const packages = ref([])
const createCodes = ref([])
const emptyCreate = () => ({ sponsorshipId: '', organizationId: '', organizationName: '', company: '', contactName: '', email: '', phone: '', tin: '', status: 'REQUESTED', amountPaid: 0, amount: null, locale: 'en', adminNotes: '', sendEmail: true })
const createForm = ref(emptyCreate())

// Organization picker: search existing organizations; the form fills from the pick.
const orgQuery = ref('')
const orgResults = ref([])
const orgSearching = ref(false)
let orgTimer = null
function searchOrgs() {
  clearTimeout(orgTimer)
  const q = orgQuery.value
  if (q.length < 2) {
    orgResults.value = []
    return
  }
  orgTimer = setTimeout(async () => {
    orgSearching.value = true
    try {
      const res = await adminApi.getOrganizations({ search: q })
      orgResults.value = (res.data || []).slice(0, 8)
    } catch {
      orgResults.value = []
    } finally {
      orgSearching.value = false
    }
  }, 250)
}
function pickOrg(o) {
  createForm.value.organizationId = o.id
  createForm.value.organizationName = o.name
  if (!createForm.value.company) createForm.value.company = o.name
  if (!createForm.value.email && o.email) createForm.value.email = o.email
  if (!createForm.value.phone && o.phoneNumbers?.length) createForm.value.phone = o.phoneNumbers[0].number || ''
  if (!createForm.value.tin && o.tinNumber) createForm.value.tin = o.tinNumber
  orgResults.value = []
  orgQuery.value = ''
}
function clearOrg() {
  createForm.value.organizationId = ''
  createForm.value.organizationName = ''
}
async function linkAll() {
  busyId.value = 'link'
  try {
    const res = await reservationApi.linkOrganizations()
    notice.value = t('admin.reservations.orgLinkedAll', { n: res.linked, leads: res.leads ?? 0 })
    await load(page.value)
  } catch (e) {
    fail(e)
  } finally {
    busyId.value = ''
  }
}
const selectedPackage = computed(() => packages.value.find((p) => p.id === createForm.value.sponsorshipId) || null)
const createBoothsIncluded = computed(() => boothsForPackage(selectedPackage.value?.type))
watch(() => createForm.value.sponsorshipId, () => { createCodes.value = [] })

async function openCreate() {
  createExisting.value = null
  createForm.value = emptyCreate()
  orgQuery.value = ''
  orgResults.value = []
  createCodes.value = []
  createError.value = ''
  creating.value = true
  try {
    if (!packages.value.length) packages.value = (await getActiveSponsorshipPackages()).sort((a, b) => (Number(b.basePrice) || 0) - (Number(a.basePrice) || 0))
  } catch {
    packages.value = []
  }
  loadBooths()
}
async function submitCreate() {
  createError.value = ''
  createBusy.value = true
  try {
    const f = createForm.value
    const created = await reservationApi.create({
      sponsorshipId: f.sponsorshipId,
      organizationId: f.organizationId || undefined,
      company: f.company,
      contactName: f.contactName,
      email: f.email,
      phone: f.phone || undefined,
      tin: f.tin || undefined,
      locale: f.locale,
      status: f.status,
      amountPaid: Number(f.amountPaid) || 0,
      amount: f.amount === null || f.amount === '' ? undefined : Number(f.amount),
      adminNotes: f.adminNotes || undefined,
      boothCodes: createCodes.value.length ? [...createCodes.value] : undefined,
      sendEmail: !!f.sendEmail
    })
    creating.value = false
    notice.value = t('admin.reservations.created', { ref: created.reference })
    await Promise.all([load(0), loadPipeline()])
  } catch (e) {
    createExisting.value = existingReservationOf(e)
    createError.value = e?.response?.data?.message || e?.message || t('admin.reservations.loadError')
  } finally {
    createBusy.value = false
  }
}


/** Reports a failure on the page and inside whichever pop-up is open, since the page banner sits behind it. */
function fail(e) {
  const message = e?.response?.data?.message || e?.message || t('admin.reservations.loadError')
  error.value = message
  if (assigning.value) assignError.value = message
  else if (boothEditorOpen.value && adminSel.value.length) boothError.value = message
  else if (creating.value) createError.value = message
  else if (editing.value) editError.value = message
  return message
}
async function loadPipeline() {
  try {
    pipeline.value = await reservationApi.pipeline()
  } catch (e) {
    fail(e)
  }
}
async function load(p = 0) {
  loading.value = true
  error.value = ''
  try {
    const data = await reservationApi.list({ q: q.value, status: statusFilter.value, page: p, size: 50 })
    // The last reservation of the last page left the filter: show the page before it.
    if (!(data?.content || []).length && p > 0) return await load(p - 1)
    rows.value = data?.content || []
    total.value = data?.totalElements || 0
    totalPages.value = data?.totalPages || 0
    page.value = p
  } catch (e) {
    fail(e)
  } finally {
    loading.value = false
  }
}
function reload() {
  load(0)
}
function setStatus(s) {
  statusFilter.value = statusFilter.value === s ? '' : s
  load(0)
}
async function save(row, body) {
  busyId.value = row.id
  error.value = ''
  try {
    const updated = await reservationApi.update(row.id, body)
    Object.assign(row, updated)
    loadPipeline()
    // Under a stage filter the reservation no longer belongs in the list: read the page again.
    if (statusFilter.value && updated?.status !== statusFilter.value) load(page.value)
  } catch (e) {
    fail(e)
    throw e
  } finally {
    busyId.value = ''
  }
}
const editing = ref(null)
const editError = ref('')
const editForm = ref({})
function openEdit(row) {
  editing.value = row
  editError.value = ''
  editForm.value = { status: row.status, amountPaid: row.amountPaid ?? 0, amount: row.amount ?? 0, assignedTo: row.assignedTo || '', boothPreference: row.boothPreference || '', adminNotes: row.adminNotes || '', paymentDueAt: row.paymentDueAt ? String(row.paymentDueAt).slice(0, 10) : '' }
}
/** Sends only what changed, so an untouched field never overwrites a concurrent edit. */
async function saveEdit() {
  const row = editing.value
  if (!row) return
  const f = editForm.value
  const body = {}
  if (f.status !== row.status) body.status = f.status
  if (Number(f.amountPaid) !== Number(row.amountPaid ?? 0)) body.amountPaid = Number(f.amountPaid) || 0
  if (Number(f.amount) !== Number(row.amount ?? 0)) body.amount = Number(f.amount) || 0
  if ((f.assignedTo || '') !== (row.assignedTo || '')) body.assignedTo = f.assignedTo
  if ((f.boothPreference || '') !== (row.boothPreference || '')) body.boothPreference = f.boothPreference
  if ((f.adminNotes || '') !== (row.adminNotes || '')) body.adminNotes = f.adminNotes
  if ((f.paymentDueAt || '') !== (row.paymentDueAt ? String(row.paymentDueAt).slice(0, 10) : '')) body.paymentDueAt = f.paymentDueAt || ''
  if (!Object.keys(body).length) {
    editing.value = null
    return
  }
  editError.value = ''
  try {
    await save(row, body)
    notice.value = t('admin.reservations.saved', { ref: row.reference })
    editing.value = null
  } catch (e) {
    editError.value = e?.response?.data?.message || e?.message || t('admin.reservations.loadError')
  }
}
async function downloadAgreement(row, lang) {
  busyId.value = row.id
  editError.value = ''
  try {
    await reservationApi.downloadAgreement(row.id, row.reference, lang)
  } catch (e) {
    editError.value = e?.response?.data?.message || e?.message || ''
  } finally {
    busyId.value = ''
  }
}

async function sendAgreement(row) {
  busyId.value = row.id
  editError.value = ''
  try {
    await reservationApi.sendAgreement(row.id)
    notice.value = t('admin.reservations.agreementSent', { email: row.email })
    setTimeout(() => Promise.all([load(page.value), loadPipeline()]), 1500)
  } catch (e) {
    fail(e)
  } finally {
    busyId.value = ''
  }
}
async function remind(row) {
  busyId.value = row.id
  editError.value = ''
  try {
    const updated = await reservationApi.remind(row.id)
    Object.assign(row, updated)
    notice.value = t('admin.reservations.reminded', { email: row.email })
  } catch (e) {
    fail(e)
  } finally {
    busyId.value = ''
  }
}
function money(v) {
  const n = Number(v)
  return Number.isNaN(n) ? '—' : n.toLocaleString(undefined, { maximumFractionDigits: 0 })
}
function statusCls(s) {
  if (s === 'PAID') return 'bg-emerald-100 text-emerald-800'
  if (s === 'DEPOSIT_PAID' || s === 'SIGNED') return 'bg-blue-100 text-blue-800'
  if (s === 'CANCELLED') return 'bg-admin-sunken/60 text-admin-subtle'
  if (s === 'AGREEMENT_SENT') return 'bg-violet-100 text-violet-800'
  return 'bg-gold-400 text-primary-950'
}
function formatDate(v) {
  if (!v) return ''
  try {
    return new Date(v).toLocaleDateString(locale.value === 'am' ? 'am-ET' : 'en-GB', { dateStyle: 'medium' })
  } catch {
    return String(v)
  }
}
onMounted(() => {
  if (typeof route.query.q === 'string') q.value = route.query.q
  return Promise.all([load(0), loadPipeline(), loadPendingMedia()])
})
</script>
