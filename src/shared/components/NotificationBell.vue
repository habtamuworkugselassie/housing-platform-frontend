<template>
  <!-- The bell in a portal's top bar. It shows a dot while something is unread, or while the portal
       itself says something needs attention; the list opens in a pop-up, and choosing a
       notification marks it read and goes to where it is dealt with. -->
  <button type="button" class="relative p-2 text-admin-subtle hover:text-primary-600" :title="tr('Notifications')" :aria-label="tr('Notifications')" data-testid="portal-bell" @click="open">
    <span class="material-icons" aria-hidden="true">notifications</span>
    <span v-if="unread > 0 || attention > 0" class="absolute right-0 top-0 h-2 w-2 rounded-full bg-red-500" data-testid="bell-dot"></span>
  </button>
  <PopUp v-if="shown" :title="tr('Notifications')" size="md" testid="notifications-popup" @close="shown = false">
    <router-link v-if="attention > 0 && attentionTo" :to="attentionTo" class="mb-3 flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900" data-testid="bell-attention" @click="shown = false">
      <span>{{ attention }} {{ attention === 1 ? tr('thing needs your attention') : tr('things need your attention') }}</span>
      <span class="material-icons !text-[18px]" aria-hidden="true">chevron_right</span>
    </router-link>
    <p v-if="error" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="notifications-error">{{ error }}</p>
    <p v-else-if="loading" class="py-6 text-center text-sm text-gray-500">{{ tr('Loading…') }}</p>
    <p v-else-if="!items.length" class="py-6 text-center text-sm text-gray-500" data-testid="notifications-empty">{{ tr('Nothing yet. Updates on your orders, payments and quotes appear here.') }}</p>
    <template v-else>
      <div class="mb-2 flex justify-end">
        <button v-if="unread > 0" type="button" class="text-xs font-semibold text-primary-700 hover:underline disabled:opacity-50" :disabled="busy" data-testid="notifications-read-all" @click="readAll">{{ tr('Mark all as read') }}</button>
      </div>
      <ul class="divide-y divide-gray-100">
        <li v-for="n in items" :key="n.id">
          <button type="button" class="flex w-full items-start gap-3 py-3 text-start hover:bg-gray-50" :data-testid="`notification-${n.id}`" @click="choose(n)">
            <span class="mt-1.5 h-2 w-2 shrink-0 rounded-full" :class="n.isRead ? 'bg-transparent' : 'bg-primary-600'" aria-hidden="true"></span>
            <span class="min-w-0 flex-1">
              <span class="block text-sm text-gray-900" :class="n.isRead ? 'font-medium' : 'font-bold'">{{ n.title }}</span>
              <span class="mt-0.5 block whitespace-pre-line text-sm text-gray-600">{{ n.message }}</span>
              <span class="mt-1 block text-xs text-gray-400">{{ when(n.createdAt) }}</span>
            </span>
            <span v-if="n.actionUrl" class="material-icons mt-1 !text-[18px] text-gray-400" aria-hidden="true">chevron_right</span>
          </button>
        </li>
      </ul>
    </template>
  </PopUp>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import PopUp from './PopUp.vue'
import { tr } from '@/i18n/autoText'
import { notificationsApi, type AppNotification } from '@/shared/api/notifications.api'

withDefaults(
  defineProps<{
    /** How many things the portal itself counts as waiting (its menu badges). */
    attention?: number
    /** Where those are listed: the portal's overview. */
    attentionTo?: string
  }>(),
  { attention: 0, attentionTo: '' }
)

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
  if (n.actionUrl && n.actionUrl.startsWith('/')) {
    shown.value = false
    router.push(n.actionUrl)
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
