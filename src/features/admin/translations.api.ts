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
  /**
   * Every sentence written in the site's pages (listed when the site was built), together with
   * the mobile app's (public/i18n/mobile-strings.json, made by the app's tool/extract_strings.py).
   * The app reads the same saved translations, so one entry here serves both. A sentence in both
   * is listed once, with the files of both.
   */
  async sentences(): Promise<AppSentence[]> {
    const r = await fetch('/i18n/strings.json', { cache: 'no-cache' })
    if (!r.ok) throw new Error(String(r.status))
    const site: AppSentence[] = await r.json()
    let app: AppSentence[] = []
    try {
      const m = await fetch('/i18n/mobile-strings.json', { cache: 'no-cache' })
      if (m.ok) app = await m.json()
    } catch {
      // The site's own list still shows.
    }
    const byText = new Map<string, AppSentence>()
    for (const s of site) byText.set(s.text, { text: s.text, files: [...s.files] })
    for (const s of app) {
      const files = s.files.map((f) => `mobile app: ${f}`)
      const known = byText.get(s.text)
      if (known) known.files.push(...files)
      else byText.set(s.text, { text: s.text, files })
    }
    return [...byText.values()].sort((a, b) => a.text.localeCompare(b.text))
  }
}
