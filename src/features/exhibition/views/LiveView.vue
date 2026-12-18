<template>
  <div class="flex min-h-[calc(100vh-4rem)] flex-col bg-transparent text-gray-900">
    <!-- Header -->
    <header v-if="active" class="sticky top-16 z-20 border-b border-gray-200 bg-white/90 backdrop-blur">
      <div class="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900"
          @click="closeActive"
        >
          <span class="material-icons !text-[18px]">arrow_back</span>
          {{ $t('live.page.back') }}
        </button>

        <div class="flex items-center gap-2">
          <span class="inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
            <span class="h-1.5 w-1.5 rounded-full bg-white motion-safe:animate-pulse" />
            {{ $t('live.page.eyebrow') }}
          </span>
          <ReportButton target-type="LIVE_BROADCAST" :target-id="active.id" :title="active.title" />
          <RouterLink
            to="/go-live"
            class="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-primary-500"
          >
            <span class="material-icons !text-[16px]">videocam</span>
            {{ $t('live.page.goLive') }}
          </RouterLink>
        </div>
      </div>
    </header>

    <!-- Active stream -->
    <div v-if="active" class="mx-auto max-w-6xl px-0 sm:px-6">
      <div class="h-[calc(100vh-56px)] sm:h-[calc(100vh-96px)] sm:mt-4 sm:overflow-hidden sm:rounded-2xl">
        <LivePlayer :key="active.id" :broadcast="active" />
      </div>
    </div>

    <!-- Grid of live streams -->
    <main v-else class="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6">
      <PageHeader :eyebrow="$t('nav.live')" :title="$t('live.page.title')" :subtitle="$t('live.page.subtitle')">
        <template v-if="broadcasts.length || replays.length" #aside>
        <div class="flex shrink-0 items-center gap-2">
          <span
            v-if="broadcasts.length"
            class="inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white"
          >
            <span class="h-1.5 w-1.5 rounded-full bg-white motion-safe:animate-pulse" />
            {{ $t('live.page.eyebrow') }}
          </span>
          <RouterLink
            to="/go-live"
            class="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-primary-700"
          >
            <span class="material-icons !text-[16px]">videocam</span>
            {{ $t('live.page.goLive') }}
          </RouterLink>
        </div>
        </template>
      </PageHeader>

      <div v-if="loading" class="mt-8 text-center text-sm text-gray-500">{{ $t('common.loading') }}</div>

      <div v-else-if="!broadcasts.length" class="flex flex-1 flex-col items-center justify-center rounded-[1.75rem] border border-gray-200 bg-white px-6 py-16 text-center">
        <span class="flex h-16 w-16 items-center justify-center rounded-full bg-primary-50 text-primary-600"><span class="material-icons !text-4xl">live_tv</span></span>
        <p class="mt-3 text-lg font-semibold">{{ $t('live.page.emptyTitle') }}</p>
        <p class="mt-1 max-w-md text-sm text-gray-600">{{ $t('live.page.emptyBody') }}</p>
        <RouterLink
          to="/go-live"
          class="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-500"
        >
          <span class="material-icons !text-[18px]">videocam</span>
          {{ $t('live.page.goLive') }}
        </RouterLink>
      </div>

      <div v-else class="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <button
          v-for="b in broadcasts"
          :key="b.id"
          type="button"
          class="group hover-lift flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white text-left hover:border-primary-400"
          @click="open(b)"
        >
          <div class="relative flex aspect-video w-full items-center justify-center bg-gray-100">
            <span class="material-icons !text-5xl text-gray-400 transition group-hover:text-primary-600">play_circle</span>
            <span class="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              <span class="h-1 w-1 rounded-full bg-white motion-safe:animate-pulse" /> {{ $t('exhibition.liveStream.badge') }}
            </span>
          </div>
          <div class="p-3">
            <p class="line-clamp-1 text-sm font-semibold">{{ b.title }}</p>
            <p class="mt-0.5 line-clamp-1 text-xs text-gray-500">
              {{ b.broadcasterName }}{{ b.companyName ? `, ${b.companyName}` : '' }}
            </p>
          </div>
        </button>
      </div>

      <!-- Past broadcasts (replays) — recorded streams that have ended -->
      <section v-if="replays.length" class="mt-12">
        <h2 class="text-lg font-semibold sm:text-xl">{{ $t('live.replays.title') }}</h2>
        <p class="mt-1 text-sm text-gray-600">{{ $t('live.replays.subtitle') }}</p>
        <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <button
            v-for="r in replays"
            :key="r.id"
            type="button"
            class="group hover-lift flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white text-left hover:border-primary-400"
            @click="openReplay(r)"
          >
            <div class="relative flex aspect-video w-full items-center justify-center bg-gray-100">
              <span class="material-icons !text-5xl text-gray-400 transition group-hover:text-primary-600">play_circle</span>
              <span class="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-gray-900/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur">
                {{ $t('live.replays.badge') }}
              </span>
            </div>
            <div class="p-3">
              <p class="line-clamp-1 text-sm font-semibold">{{ r.title }}</p>
              <p class="mt-0.5 line-clamp-1 text-xs text-gray-500">
                {{ r.broadcasterName }}{{ r.companyName ? `, ${r.companyName}` : '' }}
              </p>
            </div>
          </button>
        </div>
      </section>
    </main>

    <!-- Replay player modal -->
    <Teleport to="body">
      <div
        v-if="activeReplay"
        class="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4"
        @click.self="closeReplay"
      >
        <div class="relative w-full max-w-4xl overflow-hidden rounded-2xl bg-black">
          <button
            type="button"
            class="absolute right-2 top-2 z-10 rounded-lg bg-white/90 p-2 text-gray-900 hover:bg-white"
            :aria-label="$t('common.close')"
            @click="closeReplay"
          >
            <span class="material-icons !text-[20px]">close</span>
          </button>
          <div class="aspect-video w-full">
            <video
              :key="activeReplay.id"
              :src="mediaUrl(activeReplay.recordingUrl)"
              class="h-full w-full bg-black"
              controls
              autoplay
              playsinline
            />
          </div>
          <div class="flex items-center gap-2 p-3">
            <span class="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              {{ $t('live.replays.badge') }}
            </span>
            <span class="line-clamp-1 flex-1 text-sm font-medium text-white">{{ activeReplay.title }}</span>
            <ReportButton target-type="LIVE_BROADCAST" :target-id="activeReplay.id" :title="activeReplay.title" dark />
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import PageHeader from '@/shared/components/PageHeader.vue'
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { exhibitionApi } from '@/features/exhibition/api/exhibition.api'
import { mediaUrl } from '@/shared/api/client'
import LivePlayer from '@/features/exhibition/components/LivePlayer.vue'
import ReportButton from '@/shared/components/ReportButton.vue'

const route = useRoute()
const router = useRouter()

const broadcasts = ref([])
const replays = ref([])
const active = ref(null)
const activeReplay = ref(null)
const loading = ref(true)
let timer = null

async function refresh() {
  try {
    broadcasts.value = await exhibitionApi.listLiveBroadcasts()
  } catch {
    /* keep last known list */
  } finally {
    loading.value = false
  }
}

async function refreshReplays() {
  try {
    replays.value = await exhibitionApi.listReplays()
  } catch {
    /* replays are optional — leave as-is */
  }
}

function openReplay(r) {
  activeReplay.value = r
}
function closeReplay() {
  activeReplay.value = null
}

function open(b) {
  active.value = b
  router.replace({ query: { b: b.id } })
}

function closeActive() {
  active.value = null
  router.replace({ query: {} })
}

onMounted(async () => {
  await Promise.all([refresh(), refreshReplays()])
  // Deep link: /live?b=<id> opens straight into a stream.
  const id = route.query.b
  if (id) {
    const found = broadcasts.value.find((x) => x.id === id)
    if (found) {
      active.value = found
    } else {
      try {
        const b = await exhibitionApi.getBroadcast(String(id))
        if (b && b.status === 'LIVE') active.value = b
      } catch {
        /* not live / not found — fall back to the grid */
      }
    }
  }
  timer = window.setInterval(refresh, 15000)
})

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})
</script>
