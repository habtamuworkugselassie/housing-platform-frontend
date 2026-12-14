import { defineStore } from 'pinia'
import { ref } from 'vue'
import i18n, { ensureLocaleMessages } from '@/i18n'
import { ensureAutoText } from '@/i18n/autoText'
import { normalizeLocale, applyDocumentLocale } from '@/i18n/localeConfig'

export const useLocaleStore = defineStore('locale', () => {
  const currentLocale = ref(normalizeLocale(localStorage.getItem('locale')))

  i18n.global.locale.value = currentLocale.value
  applyDocumentLocale(currentLocale.value)

  const setLocale = async (locale) => {
    const next = normalizeLocale(locale)
    // Fetch the language before switching to it, so the page never flashes untranslated.
    await ensureLocaleMessages(next)
    ensureAutoText(next)
    currentLocale.value = next
    i18n.global.locale.value = next
    localStorage.setItem('locale', next)
    applyDocumentLocale(next)
  }

  return {
    currentLocale,
    setLocale
  }
})
