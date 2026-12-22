<template>
  <!-- The Expo's dates: one setting, read by the site, the app, the emails and the reminders. -->
  <section class="rounded-xl border border-admin-line/20 bg-admin-surface p-4" data-testid="expo-dates-card">
    <p class="text-sm font-semibold text-admin-fg">{{ $tr('Expo dates') }}</p>
    <p class="mt-1 text-xs text-admin-subtle">{{ $tr('The first and last day of the Expo. The website, the app, the emails and the visitor reminders all write the date from here, in both calendars.') }}</p>
    <div class="mt-3 flex flex-wrap items-end gap-3">
      <label class="text-xs text-admin-subtle">{{ $tr('First day') }}
        <input v-model="form.startDate" type="date" :disabled="!superAdmin" class="mt-1 block rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm text-admin-fg disabled:opacity-60" data-testid="expo-start" />
      </label>
      <label class="text-xs text-admin-subtle">{{ $tr('Last day') }}
        <input v-model="form.endDate" type="date" :min="form.startDate" :disabled="!superAdmin" class="mt-1 block rounded-lg border border-admin-line/30 bg-transparent px-3 py-2 text-sm text-admin-fg disabled:opacity-60" data-testid="expo-end" />
      </label>
      <button v-if="superAdmin" type="button" class="rounded-lg bg-admin-accent px-3 py-2 text-sm font-semibold text-admin-accent-fg disabled:opacity-60" :disabled="saving || !changed || !valid" data-testid="expo-dates-save" @click="save">{{ $t('common.save') }}</button>
      <span v-if="saved" class="text-xs font-semibold text-emerald-600" role="status" data-testid="expo-dates-saved">{{ $tr('Saved') }}</span>
    </div>
    <p class="mt-3 text-xs text-admin-subtle" data-testid="expo-dates-now">
      <span>{{ $tr('The site now says:') }}</span>
      <span class="font-semibold text-admin-fg"> {{ expoDates.texts.expo_dates }} · {{ expoDates.texts.expo_ethiopian_dates }} · {{ expoDates.texts.expo_ethiopian_dates_am }}</span>
    </p>
    <p v-if="!valid" class="mt-2 text-xs text-red-500" role="alert">{{ $tr('The last day cannot be before the first day.') }}</p>
    <p v-if="superAdmin" class="mt-2 text-xs text-admin-subtle">{{ $tr('A change shows on the website and in the app at once, and in every email sent from then on. Brochures and other documents are not changed.') }}</p>
    <p v-else class="mt-2 text-xs text-admin-subtle">{{ $tr('Only a super admin can change the Expo dates.') }}</p>
    <p v-if="error" class="mt-2 text-xs text-red-500" role="alert" data-testid="expo-dates-error">{{ error }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useAuthStore } from '@/features/auth'
import { adminApi } from '@/features/admin/api/admin.api'
import { useDisplaySettings } from '@/shared/composables/useDisplaySettings'
import { expoDates } from '@/shared/expoDates'
import { tr } from '@/i18n/autoText'

const auth = useAuthStore()
/** Only a super admin may move the Expo; other admins see the dates. */
const superAdmin = computed(() => auth.hasRole('SUPER_ADMIN'))
const { loadDisplaySettings, mergeDisplaySettings } = useDisplaySettings()

const form = reactive({ startDate: expoDates.startDate, endDate: expoDates.endDate })
const saving = ref(false)
const saved = ref(false)
const error = ref<string | null>(null)

const valid = computed(() => !!form.startDate && !!form.endDate && form.endDate >= form.startDate)
const changed = computed(() => form.startDate !== expoDates.startDate || form.endDate !== expoDates.endDate)

// The form shows the dates in force: when the settings arrive, and after a save.
watch(
  () => [expoDates.startDate, expoDates.endDate],
  ([start, end]) => Object.assign(form, { startDate: start, endDate: end })
)
loadDisplaySettings()

async function save() {
  saving.value = true
  saved.value = false
  error.value = null
  try {
    mergeDisplaySettings((await adminApi.updateExpoDates({ startDate: form.startDate, endDate: form.endDate })) as any)
    saved.value = true
  } catch (e: any) {
    error.value = e?.response?.data?.message || tr('The dates could not be saved. Try again.')
  } finally {
    saving.value = false
  }
}
</script>
