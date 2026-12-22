<template>
  <section class="space-y-4" data-testid="property-tour-editor">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h4 :class="['flex items-center gap-1.5 text-sm font-semibold', c.title]">
          <span class="material-icons !text-[18px] leading-none" aria-hidden="true">360</span>
          <span>360° tour</span>
        </h4>
        <p :class="['text-xs', c.muted]">Upload a 360° photo of each room (twice as wide as it is high), or link a tour you made on a 360° tour website. Changes are saved at once.</p>
      </div>
      <button
        v-if="hasContent"
        type="button"
        :class="['inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold', c.button]"
        data-testid="tour-preview-toggle"
        @click="previewing = !previewing"
      >
        <span class="material-icons !text-[16px] leading-none" aria-hidden="true">{{ previewing ? 'visibility_off' : 'visibility' }}</span>
        <span v-if="previewing">Hide preview</span>
        <span v-else>Preview</span>
      </button>
    </div>

    <!-- Every failure of this part is shown here, inside the pop-up. -->
    <div v-if="error" :class="['rounded-md border p-3 text-sm', c.error]" role="alert" data-testid="tour-editor-error">
      <span v-if="error.text">{{ error.text }}</span>
      <span v-else-if="error.kind === 'load'">The 360° tour could not be loaded.</span>
      <span v-else-if="error.kind === 'notImage'">Choose a JPG, PNG or WebP photo.</span>
      <span v-else-if="error.kind === 'tooLarge'">The photo is larger than 25 MB.</span>
      <span v-else-if="error.kind === 'notPanorama'">A 360° photo is twice as wide as it is high (for example 6000 × 3000).</span>
      <span v-else-if="error.kind === 'noTitle'">Give the room a name.</span>
      <span v-else-if="error.kind === 'tooMany'">A tour can have at most 30 rooms.</span>
      <span v-else-if="error.kind === 'badLink'">Use an https link from a 360° tour website: Kuula, Matterport, Momento360, CloudPano, Theasys, Panoee, Tourmkr or YouTube.</span>
      <span v-else>The change could not be saved. Try again.</span>
    </div>

    <VirtualTourViewer v-if="previewing && hasContent" :tour="tour" />

    <!-- Rooms -->
    <div>
      <p :class="['mb-2 text-xs font-semibold uppercase tracking-wide', c.muted]">Rooms</p>
      <p v-if="loading" :class="['text-xs', c.muted]">Loading…</p>
      <p v-else-if="!scenes.length" :class="['text-xs', c.muted]" data-testid="tour-no-scenes">No rooms yet.</p>
      <ul v-else :class="['divide-y rounded-lg border', c.list]">
        <li v-for="(s, i) in scenes" :key="s.id" class="flex flex-wrap items-center gap-2 p-2 sm:flex-nowrap" :data-testid="`tour-scene-${s.id}`">
          <img :src="mediaUrl(s.imageUrl)" alt="" class="h-12 w-24 shrink-0 rounded object-cover" loading="lazy" />
          <input
            v-model="titles[s.id]"
            type="text"
            maxlength="80"
            :aria-label="`Name of room ${i + 1}`"
            :class="['min-w-0 flex-1 rounded-md border px-2 py-1.5 text-sm', c.input]"
            :data-testid="`tour-scene-title-${s.id}`"
            @keydown.enter.prevent="rename(s)"
          />
          <div class="flex shrink-0 items-center gap-1">
            <button
              v-if="(titles[s.id] || '').trim() && titles[s.id].trim() !== s.title"
              type="button"
              :class="['rounded-md border px-2 py-1 text-xs font-semibold', c.button]"
              :disabled="busy"
              :data-testid="`tour-scene-rename-${s.id}`"
              @click="rename(s)"
            >
              Save name
            </button>
            <button type="button" :class="['rounded-md p-1', c.icon]" :disabled="busy || i === 0" aria-label="Move up" :data-testid="`tour-scene-up-${s.id}`" @click="move(i, -1)">
              <span class="material-icons !text-[20px] leading-none" aria-hidden="true">arrow_upward</span>
            </button>
            <button type="button" :class="['rounded-md p-1', c.icon]" :disabled="busy || i === scenes.length - 1" aria-label="Move down" :data-testid="`tour-scene-down-${s.id}`" @click="move(i, 1)">
              <span class="material-icons !text-[20px] leading-none" aria-hidden="true">arrow_downward</span>
            </button>
            <button type="button" class="rounded-md p-1 text-red-500 hover:bg-red-500/10" :disabled="busy" aria-label="Delete room" :data-testid="`tour-scene-delete-${s.id}`" @click="remove(s)">
              <span class="material-icons !text-[20px] leading-none" aria-hidden="true">delete</span>
            </button>
          </div>
        </li>
      </ul>
    </div>

    <!-- Add a room: a plain block, not a <form>, because it sits inside the property edit form. -->
    <div :class="['space-y-2 rounded-lg border-2 border-dashed p-3', c.list]">
      <p :class="['text-xs font-semibold', c.title]">Add a room</p>
      <div class="grid gap-2 sm:grid-cols-2">
        <label :class="['text-xs', c.muted]">
          <span>Room name</span>
          <input
            v-model="newTitle"
            type="text"
            maxlength="80"
            placeholder="Living room"
            :class="['mt-1 block w-full rounded-md border px-2 py-1.5 text-sm', c.input]"
            data-testid="tour-new-title"
          />
        </label>
        <label :class="['text-xs', c.muted]">
          <span>360° photo</span>
          <input
            ref="fileInput"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            class="mt-1 block w-full text-xs"
            data-testid="tour-new-file"
            @change="onFile"
          />
        </label>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <button
          type="button"
          :class="['inline-flex items-center gap-1 rounded-md border px-3 py-1.5 text-sm font-semibold', c.button]"
          :disabled="!file || busy"
          data-testid="tour-upload"
          @click="upload"
        >
          <span class="material-icons !text-[18px] leading-none" aria-hidden="true">upload</span>
          <span v-if="uploading">Uploading…</span>
          <span v-else>Upload room</span>
        </button>
        <span :class="['text-[11px]', c.muted]">JPG, PNG or WebP, up to 25 MB, for example 6000 × 3000.</span>
      </div>
    </div>

    <!-- A tour hosted elsewhere -->
    <div class="space-y-2">
      <label :class="['block text-xs font-semibold uppercase tracking-wide', c.muted]" for="tour-external-url">Link to a tour on a 360° website</label>
      <div class="flex flex-col gap-2 sm:flex-row">
        <input
          id="tour-external-url"
          v-model="link"
          type="url"
          inputmode="url"
          placeholder="https://kuula.co/share/..."
          :class="['min-w-0 flex-1 rounded-md border px-2 py-1.5 text-sm', c.input]"
          data-testid="tour-link"
          @keydown.enter.prevent="saveLink"
        />
        <div class="flex gap-2">
          <button type="button" :class="['rounded-md border px-3 py-1.5 text-sm font-semibold', c.button]" :disabled="busy || !linkChanged" data-testid="tour-link-save" @click="saveLink">Save link</button>
          <button v-if="tour.externalUrl" type="button" class="rounded-md border border-red-300 px-3 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-500/10" :disabled="busy" data-testid="tour-link-clear" @click="clearLink">Remove link</button>
        </div>
      </div>
      <p :class="['text-[11px]', c.muted]">Kuula, Matterport, Momento360, CloudPano, Theasys, Panoee, Tourmkr or a YouTube 360° video.</p>
    </div>
  </section>
</template>

<script setup>
import { trf } from '@/i18n/autoText'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { mediaUrl } from '@/shared/api/client'
import { confirmDialog } from '@/shared/dialogs'
import { tourApiFor, orderedScenes } from '../api/tour.api'
import { isAllowedTourUrl, tourHasContent } from '../tour/tourHosts'
import VirtualTourViewer from './VirtualTourViewer.vue'

/**
 * The company's (or an admin's) editor for a property's or a building's 360° tour, inside its edit
 * pop-up: rooms (upload, rename, move, delete) and the link to a tour hosted elsewhere. Every change
 * is saved at once, and every failure is shown here.
 */
const props = defineProps({
  propertyId: { type: String, required: true },
  /** Whose tour: 'properties' (default) or 'buildings'; propertyId is then the building's id. */
  kind: { type: String, default: 'properties' },
  /** 'workspace' (light pop-up) or 'admin' (the admin portal's theme tokens). */
  variant: { type: String, default: 'workspace' }
})

const MAX_BYTES = 25 * 1024 * 1024
const MAX_SCENES = 30
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

const CLASSES = {
  workspace: {
    title: 'text-gray-800',
    muted: 'text-gray-500',
    list: 'border-gray-200 divide-gray-100',
    input: 'border-gray-300 bg-white text-gray-900 focus:border-primary-400 focus:ring-2 focus:ring-primary-400',
    button: 'border-gray-300 text-gray-700 hover:border-primary-400 hover:bg-primary-50 disabled:opacity-50',
    icon: 'text-gray-600 hover:bg-gray-100 disabled:opacity-30',
    error: 'border-red-200 bg-red-50 text-red-700'
  },
  admin: {
    title: 'text-admin-fg',
    muted: 'text-admin-subtle',
    list: 'border-admin-line/20 divide-admin-line/10',
    input: 'border-admin-line/30 bg-admin-field/10 text-admin-fg',
    button: 'border-admin-line/30 text-admin-fg hover:bg-admin-field/10 disabled:opacity-50',
    icon: 'text-admin-fg hover:bg-admin-field/10 disabled:opacity-30',
    error: 'border-admin-danger/40 bg-admin-danger/10 text-admin-danger'
  }
}
const c = computed(() => CLASSES[props.variant] || CLASSES.workspace)
const api = tourApiFor(props.kind)

const tour = ref({ externalUrl: null, scenes: [] })
const scenes = computed(() => orderedScenes(tour.value))
const hasContent = computed(() => tourHasContent(tour.value))
const titles = reactive({})
const loading = ref(false)
const busy = ref(false)
const uploading = ref(false)
const error = ref(null) // { kind } for what is checked here, { text } for what the server said
const previewing = ref(false)

const newTitle = ref('')
const file = ref(null)
const fileInput = ref(null)
const link = ref('')
const linkChanged = computed(() => (link.value || '').trim() !== (tour.value.externalUrl || ''))

function setTour(next) {
  tour.value = { externalUrl: next?.externalUrl || null, scenes: Array.isArray(next?.scenes) ? next.scenes : [] }
  for (const k of Object.keys(titles)) delete titles[k]
  for (const s of tour.value.scenes) titles[s.id] = s.title
  link.value = tour.value.externalUrl || ''
}

function fail(err, kind = 'save') {
  const text = err?.response?.data?.message
  error.value = text ? { text: String(text) } : { kind }
}

async function load() {
  loading.value = true
  error.value = null
  try {
    setTour(await api.get(props.propertyId))
  } catch (err) {
    if (err?.response?.status === 404) setTour(null)
    else fail(err, 'load')
  } finally {
    loading.value = false
  }
}

async function run(action) {
  busy.value = true
  error.value = null
  try {
    setTour(await action())
    return true
  } catch (err) {
    fail(err)
    return false
  } finally {
    busy.value = false
  }
}

/** Width / height of an image file, or null where the browser cannot tell (then the server checks). */
function ratioOf(f) {
  return new Promise((resolve) => {
    if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function' || typeof Image === 'undefined') return resolve(null)
    const url = URL.createObjectURL(f)
    const img = new Image()
    const done = (v) => {
      URL.revokeObjectURL(url)
      resolve(v)
    }
    img.onload = () => done(img.naturalHeight ? img.naturalWidth / img.naturalHeight : null)
    img.onerror = () => done(null)
    img.src = url
    setTimeout(() => done(null), 5000)
  })
}

function onFile(e) {
  const f = e.target.files?.[0] ?? null
  error.value = null
  file.value = null
  if (!f) return
  if (!TYPES.includes(f.type)) return (error.value = { kind: 'notImage' })
  if (f.size > MAX_BYTES) return (error.value = { kind: 'tooLarge' })
  file.value = f
}

async function upload() {
  if (!file.value) return
  const title = newTitle.value.trim()
  if (!title) return (error.value = { kind: 'noTitle' })
  if (scenes.value.length >= MAX_SCENES) return (error.value = { kind: 'tooMany' })
  const ratio = await ratioOf(file.value)
  if (ratio !== null && (ratio < 1.9 || ratio > 2.1)) return (error.value = { kind: 'notPanorama' })
  uploading.value = true
  const ok = await run(() => api.addScene(props.propertyId, file.value, title))
  uploading.value = false
  if (ok) {
    newTitle.value = ''
    file.value = null
    if (fileInput.value) fileInput.value.value = ''
  }
}

function rename(s) {
  const title = (titles[s.id] || '').trim()
  if (!title) return (error.value = { kind: 'noTitle' })
  if (title === s.title) return
  return run(() => api.updateScene(props.propertyId, s.id, { title }))
}

/** Moves a room one place: the server puts it at its new (0-based) place and renumbers the rest. */
function move(index, step) {
  const to = index + step
  const s = scenes.value[index]
  if (!s || to < 0 || to >= scenes.value.length) return
  return run(() => api.updateScene(props.propertyId, s.id, { sortOrder: to }))
}

async function remove(s) {
  if (!(await confirmDialog(trf('Delete the room "{{title}}" from the 360° tour?', { title: s.title })))) return
  return run(() => api.removeScene(props.propertyId, s.id))
}

function saveLink() {
  const value = (link.value || '').trim()
  if (value && !isAllowedTourUrl(value)) return (error.value = { kind: 'badLink' })
  return run(() => api.setExternalUrl(props.propertyId, value || null))
}

function clearLink() {
  link.value = ''
  return run(() => api.setExternalUrl(props.propertyId, null))
}

onMounted(load)
watch(() => props.propertyId, load)
</script>
