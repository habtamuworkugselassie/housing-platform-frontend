<template>
  <!-- Anyone watching can tell the organizers a broadcast is objectionable. The form and anything
       that goes wrong with it stay inside the pop-up. -->
  <button
    type="button"
    class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
    :class="dark ? 'bg-white/10 text-white hover:bg-white/20' : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50'"
    data-testid="report-broadcast"
    @click.stop.prevent="open"
  >
    <span class="material-icons !text-[16px]" aria-hidden="true">flag</span>
    {{ $tr('Report') }}
  </button>
  <Teleport to="body">
    <PopUp v-if="shown" :title="$tr('Report this broadcast')" :closeable="!sending" top testid="report-popup" @close="shown = false">
      <div v-if="sent" data-testid="report-sent">
        <p class="font-semibold text-gray-900">{{ $tr('Thank you. Your report was sent.') }}</p>
        <p class="mt-1 text-sm text-gray-600">{{ $tr('Our team reviews every report and removes broadcasts that break the rules.') }}</p>
        <div class="mt-5 flex justify-end">
          <button type="button" class="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700" @click="shown = false">{{ $tr('Done') }}</button>
        </div>
      </div>
      <form v-else class="space-y-3" @submit.prevent="send">
        <p class="line-clamp-1 text-sm text-gray-600">{{ broadcast.title }}</p>
        <label v-for="r in reasons" :key="r.value" class="flex items-center gap-3 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-800">
          <input v-model="reason" type="radio" name="report-reason" :value="r.value" class="h-4 w-4 accent-primary-600" :data-testid="`report-reason-${r.value}`" />
          {{ $tr(r.label) }}
        </label>
        <textarea
          v-model="details"
          rows="3"
          maxlength="1000"
          class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900"
          :placeholder="$tr('What did you see? (optional)')"
          data-testid="report-details"
        />
        <p v-if="error" class="text-sm text-red-600" role="alert" data-testid="report-error">{{ error }}</p>
        <div class="flex justify-end gap-2">
          <button type="button" class="rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" :disabled="sending" @click="shown = false">{{ $tr('Cancel') }}</button>
          <button type="submit" class="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50" :disabled="sending" data-testid="report-send">
            {{ sending ? $tr('Sending…') : $tr('Send report') }}
          </button>
        </div>
      </form>
    </PopUp>
  </Teleport>
</template>

<script setup>
import { ref } from 'vue'
import PopUp from '@/shared/components/PopUp.vue'
import { tr } from '@/i18n/autoText'
import { exhibitionApi } from '@/features/exhibition/api/exhibition.api'

const props = defineProps({
  broadcast: { type: Object, required: true },
  /** On the black player surfaces. */
  dark: { type: Boolean, default: false }
})

const reasons = [
  { value: 'INAPPROPRIATE', label: 'Offensive or sexual content' },
  { value: 'HARASSMENT', label: 'Harassment or hate' },
  { value: 'SCAM_OR_FRAUD', label: 'A scam or misleading offer' },
  { value: 'ILLEGAL', label: 'Something illegal or dangerous' },
  { value: 'OTHER', label: 'Something else' }
]

const shown = ref(false)
const reason = ref('')
const details = ref('')
const error = ref('')
const sending = ref(false)
const sent = ref(false)

function open() {
  reason.value = ''
  details.value = ''
  error.value = ''
  sent.value = false
  shown.value = true
}

async function send() {
  if (!reason.value) {
    error.value = tr('Choose a reason.')
    return
  }
  if (reason.value === 'OTHER' && !details.value.trim()) {
    error.value = tr('Tell us what is wrong with this broadcast.')
    return
  }
  sending.value = true
  error.value = ''
  try {
    await exhibitionApi.reportBroadcast(props.broadcast.id, reason.value, details.value.trim())
    sent.value = true
  } catch (e) {
    error.value = e?.response?.data?.message || e?.message || tr('Could not send the report. Try again.')
  } finally {
    sending.value = false
  }
}
</script>
