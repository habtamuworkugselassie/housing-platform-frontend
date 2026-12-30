<template>
  <div v-if="whatsappHref || telegramHref" class="flex flex-wrap items-center gap-2">
    <!-- Tap-to-chat. WhatsApp is derived from the seller's phone; Telegram is the stored t.me link.
         Bordered pills keep the page's theme (the brand colour is only on the small icon). -->
    <a
      v-if="whatsappHref"
      :href="whatsappHref"
      target="_blank"
      rel="noopener noreferrer"
      class="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 py-2 text-sm font-semibold text-gray-800 transition-colors hover:border-primary-300 hover:bg-primary-50"
    >
      <svg class="h-4 w-4" viewBox="0 0 24 24" fill="#25D366" aria-hidden="true">
        <path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.945C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 018.413 3.488 11.824 11.824 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 001.51 5.26l-.999 3.648 3.979-1.207zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
      </svg>
      {{ $tr('Chat on WhatsApp') }}
    </a>
    <a
      v-if="telegramHref"
      :href="telegramHref"
      target="_blank"
      rel="noopener noreferrer"
      class="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 py-2 text-sm font-semibold text-gray-800 transition-colors hover:border-primary-300 hover:bg-primary-50"
    >
      <svg class="h-4 w-4" viewBox="0 0 24 24" fill="#229ED9" aria-hidden="true">
        <path d="M11.944 0A12 12 0 000 12a12 12 0 0012 12 12 12 0 0012-12A12 12 0 0012 0a12 12 0 00-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 01.171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
      </svg>
      {{ $tr('Message on Telegram') }}
    </a>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  // A display phone string ("+251 91 123 4567") or raw number; WhatsApp needs only the digits.
  phone: { type: String, default: '' },
  // The stored Telegram link (a full t.me URL) or a bare @handle.
  telegramUrl: { type: String, default: '' }
})

const whatsappHref = computed(() => {
  const digits = String(props.phone || '').replace(/[^0-9]/g, '')
  return digits.length >= 8 ? `https://wa.me/${digits}` : ''
})

const telegramHref = computed(() => {
  // A stored @handle or t.me link wins; otherwise open a chat by the seller's phone, the way
  // WhatsApp does. Telegram resolves https://t.me/+<international number> to that person (when
  // their privacy lets others find them by phone).
  const t = String(props.telegramUrl || '').trim()
  if (t) {
    if (/^https?:\/\//i.test(t)) return t
    return `https://t.me/${t.replace(/^@/, '')}`
  }
  const digits = String(props.phone || '').replace(/[^0-9]/g, '')
  return digits.length >= 8 ? `https://t.me/+${digits}` : ''
})
</script>
