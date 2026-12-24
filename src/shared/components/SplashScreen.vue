<template>
  <Transition name="splash-fade">
    <div
      v-if="visible"
      class="splash-screen fixed inset-0 z-[9999] flex min-h-[100dvh] flex-col overflow-y-auto px-4 py-5 sm:px-6 sm:py-8"
      aria-label="Splash screen"
      aria-modal="true"
      role="dialog"
    >
      <!-- Content: event logo (full lockup) + sr-only title + sponsor logo and name -->
      <div class="splash-screen__content flex min-h-0 flex-1 flex-col items-center justify-center text-center">
        <div
          class="splash-screen__brand max-w-[min(100%,360px)] w-full"
        >
          <BrandLogoDraw class="mx-auto h-[min(24dvh,190px)] w-auto select-none" />
        </div>
        <p class="sr-only">{{ appTitle }}</p>

        <!-- The top sponsors (the server chooses the levels). Each logo is drawn in after ours:
             its frame is traced, then the logo is uncovered. -->
        <div
          v-if="exclusiveOrgs.length > 0"
          class="mt-6 grid w-full max-w-2xl grid-cols-1 gap-3 sm:mt-8 sm:grid-cols-2 sm:gap-4"
        >
          <div
            v-for="(org, index) in exclusiveOrgs"
            :key="org.id || org.name"
            class="splash-screen__sponsor flex min-w-0 items-center gap-3 text-left"
            :style="{ '--draw-delay': `${SPONSORS_AFTER_MS + index * SPONSOR_STEP_MS}ms` }"
          >
            <div
              class="splash-screen__logo relative flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/10 sm:h-14 sm:w-14"
            >
              <svg class="splash-screen__frame" viewBox="0 0 56 56" aria-hidden="true">
                <rect x="1" y="1" width="54" height="54" rx="11" />
              </svg>
              <img
                v-if="org.logoUrl"
                :src="mediaUrl(org.logoUrl)"
                :alt="org.name"
                class="splash-screen__mark h-full w-full object-contain"
              />
              <span
                v-else
                class="splash-screen__mark text-lg font-bold text-white sm:text-xl"
              >
                {{ (org.name || '').charAt(0).toUpperCase() }}
              </span>
            </div>
            <p class="splash-screen__name min-w-0 text-sm font-medium leading-snug text-white/90 sm:text-base">
              {{ org.name }}
              <SampleBadge v-if="org.sample" size="sm" class="ml-1 align-middle" />
            </p>
          </div>
        </div>
      </div>

      <!-- Enter button at bottom -->
      <div class="flex justify-center pt-5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pt-8">
        <button
          type="button"
          class="inline-flex min-h-12 w-full max-w-xs items-center justify-center rounded-lg bg-[#e8b95d] px-8 py-3 text-sm font-semibold uppercase tracking-wider text-[#102435] shadow-lg shadow-black/20 transition-colors hover:bg-[#f4c977] focus:outline-none focus:ring-2 focus:ring-[#f4c977] focus:ring-offset-2 focus:ring-offset-[#102435] disabled:opacity-50 disabled:bg-white/50"
          :disabled="dismissing"
          @click="dismiss"
        >
          {{ $t('splash.enter') }}
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import SampleBadge from '@/shared/components/SampleBadge.vue'
import { ref, onMounted, onUnmounted } from 'vue'
import { mediaUrl } from '@/shared/api/client'
import BrandLogoDraw from '@/shared/components/BrandLogoDraw.vue'
import { getSplashOrganizations } from '@/features/exhibition/api/exhibition.api'

const props = defineProps({
  /** App title shown on splash */
  appTitle: { type: String, default: 'Ethio Build Connect' },
  /** Auto-dismiss after this many ms (0 = disabled) */
  autoDismissMs: { type: Number, default: 5000 }
})

const emit = defineEmits(['dismiss'])

const visible = ref(true)
const dismissing = ref(false)
const exclusiveOrgs = ref([])
let autoTimer = null

// A sponsor's logo starts to be drawn once ours is (BrandLogoDraw takes about two seconds), one
// after the other.
const SPONSORS_AFTER_MS = 2000
const SPONSOR_STEP_MS = 180

function dismiss() {
  if (dismissing.value) return
  dismissing.value = true
  if (autoTimer) {
    clearTimeout(autoTimer)
    autoTimer = null
  }
  visible.value = false
  setTimeout(() => emit('dismiss'), 300)
}

onMounted(async () => {
  try {
    const list = await getSplashOrganizations()
    exclusiveOrgs.value = list || []
  } catch (err) {
    console.error('Failed to load the sponsors for splash:', err)
  }
  if (props.autoDismissMs > 0) {
    autoTimer = setTimeout(dismiss, props.autoDismissMs)
  }
})

onUnmounted(() => {
  if (autoTimer) clearTimeout(autoTimer)
})
</script>

<style scoped>
.splash-fade-enter-active {
  transition: opacity 0.3s ease;
}
/* Leave: zoom in slightly while fading, so dismissing the splash reads as
   diving into the site behind it and hands off to the page's entrance. */
.splash-fade-leave-active {
  transition: opacity 0.55s ease, transform 0.55s cubic-bezier(0.4, 0, 0.2, 1);
  will-change: opacity, transform;
}
.splash-fade-enter-from {
  opacity: 0;
}
.splash-fade-leave-to {
  opacity: 0;
  transform: scale(1.08);
}

@media (prefers-reduced-motion: reduce) {
  .splash-fade-leave-active {
    transition: opacity 0.3s ease;
  }
  .splash-fade-leave-to {
    transform: none;
  }
}

.splash-screen {
  background: linear-gradient(135deg, rgba(76, 29, 149, .28), rgba(46, 16, 101, .12));
  backdrop-filter: blur(3px);
}

.splash-screen__content {
  padding: clamp(1.5rem, 5vw, 3rem);
  border: 1px solid rgba(255, 255, 255, .18);
  border-radius: 1.5rem;
  background: rgba(46, 16, 101, .8);
  box-shadow: 0 1.5rem 5rem rgba(46, 16, 101, .3);
  backdrop-filter: blur(18px);
}

.splash-screen__brand {
  padding: .75rem;
}

.splash-screen__sponsor {
  padding: .75rem;
  border: 1px solid rgba(255, 255, 255, .12);
  border-radius: .85rem;
  background: rgba(255, 255, 255, .07);
}

/* A sponsor's logo is drawn in: the frame is traced, then the logo is uncovered from the left. */
.splash-screen__sponsor {
  opacity: 0;
  animation: splash-appear .25s ease-out var(--draw-delay, 0ms) forwards;
}
.splash-screen__frame {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  fill: none;
  stroke: #e8b95d;
  stroke-width: 1.5;
  /* The frame's own length (a little more), not pathLength: see BrandLogoDraw. */
  stroke-dasharray: 200;
  stroke-dashoffset: 200;
  animation: splash-trace .7s ease-in-out var(--draw-delay, 0ms) forwards;
}
.splash-screen__mark {
  clip-path: inset(0 100% 0 0);
  animation: splash-uncover .5s ease-out calc(var(--draw-delay, 0ms) + .45s) forwards;
}
.splash-screen__name {
  opacity: 0;
  animation: splash-appear .4s ease-out calc(var(--draw-delay, 0ms) + .55s) forwards;
}
@keyframes splash-trace { to { stroke-dashoffset: 0; } }
@keyframes splash-uncover { to { clip-path: inset(0 0 0 0); } }
@keyframes splash-appear { to { opacity: 1; } }

@media (prefers-reduced-motion: reduce) {
  .splash-screen__sponsor { animation: none; opacity: 1; }
  .splash-screen__frame { animation: none; stroke-dashoffset: 0; }
  .splash-screen__mark { animation: none; clip-path: none; }
  .splash-screen__name { animation: none; opacity: 1; }
}

@media (max-width: 639px) {
  .splash-screen { justify-content: center; }
  .splash-screen__content { padding: 1.25rem; }
  .splash-screen__brand { padding: .25rem; }
}
</style>
