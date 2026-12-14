import api from '@/shared/api/client'

export interface SavedTranslation {
  locale: string
  source: string
  translation: string
  updatedAt: string
}
/** One sentence of the app, as the build lists it, with the files it appears in. */
export interface AppSentence {
  text: string
  files: string[]
}

export const translationsApi = {
  /** What admins have typed so far for a language. */
  async saved(locale = 'am'): Promise<SavedTranslation[]> {
    return (await api.get<SavedTranslation[]>('/admin/translations', { params: { locale } })).data
  },
  /** Saves the translation of a sentence; an empty one removes it. */
  async save(locale: string, source: string, translation: string): Promise<SavedTranslation | null> {
    const r = await api.put<SavedTranslation>('/admin/translations', { locale, source, translation })
    return r.status === 204 ? null : r.data
  },
  /** Every sentence written in the app's pages, listed when the app was built. */
  async sentences(): Promise<AppSentence[]> {
    const r = await fetch('/i18n/strings.json', { cache: 'no-cache' })
    if (!r.ok) throw new Error(String(r.status))
    return r.json()
  }
}
