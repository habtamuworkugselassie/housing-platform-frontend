<template>
  <!-- The bell in a portal's top bar. It shows a dot while something is unread, or while the portal
       itself says something needs attention; the list opens in a pop-up, and choosing a
       notification marks it read and goes to where it is dealt with. -->
  <button type="button" class="relative p-2 text-admin-subtle hover:text-primary-600" :title="tr('Notifications')" :aria-label="tr('Notifications')" data-testid="portal-bell" @click="open">
    <span class="material-icons" aria-hidden="true">notifications</span>
    <span v-if="unread > 0 || attention > 0 || waitingNow.length" class="absolute right-0 top-0 h-2 w-2 rounded-full bg-red-500" data-testid="bell-dot"></span>
  </button>
  <PopUp v-if="shown" :title="tr('Notifications')" size="md" :tone="tone" testid="notifications-popup" @close="shown = false">
    <!-- What waits in the portal, each with its count, leading to the page where it is dealt with. -->
    <ul v-if="waitingNow.length" class="mb-3 space-y-1.5" data-testid="bell-waiting">
      <li v-for="w in waitingNow" :key="w.to">
        <router-link :to="w.to" class="flex items-center justify-between gap-3 rounded-lg bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100" :data-testid="`bell-waiting-${w.key}`" @click="shown = false">
          <span>{{ w.label }}</span>
          <span class="flex items-center gap-1"><span class="rounded-full bg-amber-200 px-2 py-0.5 text-xs font-bold">{{ w.count }}</span><span class="material-icons !text-[18px]" aria-hidden="true">chevron_right</span></span>
        </router-link>
      </li>
    </ul>
    <router-link v-if="attention > 0 && attentionTo" :to="attentionTo" class="mb-3 flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900" data-testid="bell-attention" @click="shown = false">
      <span>{{ attention }} {{ attention === 1 ? tr('thing needs your attention') : tr('things need your attention') }}</span>
      <span class="material-icons !text-[18px]" aria-hidden="true">chevron_right</span>
    </router-link>
    <p v-if="error" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="notifications-error">{{ error }}</p>
    <p v-else-if="loading" class="py-6 text-center text-sm" :class="look.soft">{{ tr('Loading…') }}</p>
    <p v-else-if="!items.length" class="py-6 text-center text-sm" :class="look.soft" data-testid="notifications-empty">{{ emptyText || tr('Nothing yet. Updates on your orders, payments and quotes appear here.') }}</p>
    <template v-else>
      <div class="mb-2 flex justify-end">
        <button v-if="unread > 0" type="button" :class="['text-xs font-semibold hover:underline disabled:opacity-50', look.link]" :disabled="busy" data-testid="notifications-read-all" @click="readAll">{{ tr('Mark all as read') }}</button>
      </div>
      <ul :class="['divide-y', look.divide]">
        <li v-for="n in items" :key="n.id">
          <button type="button" :class="['flex w-full items-start gap-3 py-3 text-start', look.hover]" :data-testid="`notification-${n.id}`" @click="choose(n)">
            <span class="mt-1.5 h-2 w-2 shrink-0 rounded-full" :class="n.isRead ? 'bg-transparent' : 'bg-primary-600'" aria-hidden="true"></span>
            <span class="min-w-0 flex-1">
              <span class="block text-sm" :class="[look.strong, n.isRead ? 'font-medium' : 'font-bold']">{{ n.title }}</span>
              <span class="mt-0.5 block whitespace-pre-line text-sm" :class="look.soft">{{ n.message }}</span>
              <span class="mt-1 block text-xs" :class="look.faint">{{ when(n.createdAt) }}</span>
            </span>
            <span v-if="leadsSomewhere(n)" class="material-icons mt-1 !text-[18px] text-gray-400" aria-hidden="true">chevron_right</span>
          </button>
        </li>
      </ul>
    </template>
  </PopUp>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import PopUp from './PopUp.vue'
import { tr } from '@/i18n/autoText'
import { notificationsApi, type AppNotification } from '@/shared/api/notifications.api'

const props = withDefaults(
  defineProps<{
    /** How many things the portal itself counts as waiting (its menu badges). */
    attention?: number
    /** Where those are listed: the portal's overview. */
    attentionTo?: string
    /** What waits in the portal, one line each with its count and the page it is dealt with on.
        A line whose count is 0 is not shown. */
    waiting?: { key: string; label: string; count: number; to: string }[]
    /** 'admin' in the admin portal. */
    tone?: 'admin' | 'plain'
    /** A notification leads only to a page under this address: an admin stays in the admin portal
        (`/admin`). Empty: any page of the site. */
    within?: string
    emptyText?: string
  }>(),
  { attention: 0, attentionTo: '', waiting: () => [], tone: 'plain', within: '', emptyText: '' }
)

const waitingNow = computed(() => props.waiting.filter((w) => w.count > 0))
const look = computed(() =>
  props.tone === 'admin'
    ? { soft: 'text-admin-muted', faint: 'text-admin-subtle', strong: 'text-admin-fg', link: 'text-admin-fg', divide: 'divide-admin-line/10', hover: 'hover:bg-admin-line/5' }
    : { soft: 'text-gray-600', faint: 'text-gray-400', strong: 'text-gray-900', link: 'text-primary-700', divide: 'divide-gray-100', hover: 'hover:bg-gray-50' }
)
/** Whether choosing it goes to a page: its own address, inside the portal the bell is in. */
const leadsSomewhere = (n: AppNotification) => !!n.actionUrl && n.actionUrl.startsWith('/') && (!props.within || n.actionUrl === props.within || n.actionUrl.startsWith(props.within + '/'))

const router = useRouter()
const shown = ref(false)
const items = ref<AppNotification[]>([])
const unread = ref(0)
const loading = ref(false)
const busy = ref(false)
const error = ref('')
let timer: ReturnType<typeof setInterval> | null = null

// The count is a convenience: when it cannot be read the bell simply shows no dot.
async function refreshCount() {
  try {
    unread.value = await notificationsApi.unreadCount()
  } catch {
    /* keep the last known count */
  }
}

async function open() {
  shown.value = true
  loading.value = true
  error.value = ''
  try {
    items.value = await notificationsApi.list()
  } catch (e: any) {
    error.value = e?.response?.data?.message || tr('Your notifications could not be loaded.')
  } finally {
    loading.value = false
  }
}

async function choose(n: AppNotification) {
  if (!n.isRead) {
    n.isRead = true
    unread.value = Math.max(0, unread.value - 1)
    // Reading it is not worth stopping the person for: a failure shows again as unread next time.
    notificationsApi.markRead(n.id).catch(() => {})
  }
  if (leadsSomewhere(n)) {
    shown.value = false
    router.push(n.actionUrl as string)
  }
}

async function readAll() {
  busy.value = true
  error.value = ''
  try {
    await notificationsApi.markAllRead()
    items.value.forEach((n) => (n.isRead = true))
    unread.value = 0
  } catch (e: any) {
    error.value = e?.response?.data?.message || tr('Could not mark them as read.')
  } finally {
    busy.value = false
  }
}

function when(iso: string) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  } catch {
    return iso
  }
}

onMounted(() => {
  refreshCount()
  timer = setInterval(refreshCount, 60000)
})
onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})
</script>
