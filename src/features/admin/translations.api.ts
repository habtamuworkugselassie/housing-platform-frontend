import api from '@/shared/api/client'

export interface SavedTranslation {
  locale: string
  source: string
  translation: string
  /** Who wrote it: an admin here, or the AI for a sentence no one had translated. */
  origin?: 'ADMIN' | 'MACHINE'
  updatedAt: string
}
/** One sentence of the app, as the build lists it, with the files it appears in. */
export interface AppSentence {
  text: string
  files: string[]
}

/** A piece of text a person typed in English, and its Amharic. */
export interface ContentTranslation {
  id: string
  locale: string
  source: string
  translation: string | null
  status: 'PENDING' | 'DONE' | 'FAILED'
  origin: 'MACHINE' | 'ADMIN'
  updatedAt: string
}
export interface ContentTranslationList {
  entries: ContentTranslation[]
  /** The page shown, and how many texts match in all. */
  page?: number
  total?: number
  pending: number
  failed: number
  machineConfigured: boolean
}

export interface ContentLanguage {
  code: string
  name: string
}
/** How typed content is translated: the languages, and when the machine is asked. */
export interface ContentTranslationSettings {
  languages: ContentLanguage[]
  translateOnSave: boolean
  translateOnRead: boolean
}
/** A kind of text the public pages read (a field of a record), and whether it is translated. */
export interface ContentField {
  name: string
  enabled: boolean
  sample: string | null
}

export const translationsApi = {
  async contentSettings(): Promise<ContentTranslationSettings> {
    return (await api.get<ContentTranslationSettings>('/admin/content-translations/settings')).data
  },
  async saveContentSettings(settings: ContentTranslationSettings): Promise<ContentTranslationSettings> {
    return (await api.put<ContentTranslationSettings>('/admin/content-translations/settings', settings)).data
  },
  async contentFields(): Promise<ContentField[]> {
    return (await api.get<ContentField[]>('/admin/content-translations/fields')).data
  },
  async setContentField(name: string, enabled: boolean): Promise<ContentField> {
    return (await api.put<ContentField>(`/admin/content-translations/fields/${encodeURIComponent(name)}`, { enabled })).data
  },
  /** Asks the machine now for everything that waits; returns how many texts wait. The run goes on until none does. */
  async runContentTranslation(): Promise<number> {
    return Number((await api.post<{ waiting?: number }>('/admin/content-translations/run')).data?.waiting ?? 0)
  },
  /** Asks the machine again for one text, now; a refusal says why. The request may take a minute. */
  async retryContent(id: string): Promise<ContentTranslation> {
    return (await api.post<ContentTranslation>(`/admin/content-translations/${id}/retry`)).data
  },
  /** Sends everything that waits or could not be translated back to the machine, in the background. */
  async retryAllContent(): Promise<void> {
    await api.post('/admin/content-translations/retry')
  },
  /** How many texts wait for the machine, are translated, or could not be translated. */
  async contentProgress(): Promise<{ waiting: number; translated: number; failed: number }> {
    return (await api.get<{ waiting: number; translated: number; failed: number }>('/admin/content-translations/progress')).data
  },
  /**
   * One page of typed content (titles, descriptions, addresses) and its translation, newest first.
   * The server searches and filters the whole table: `status` is a status, or MISSING for all that
   * have no translation; `origin` is who translated it.
   */
  async content(locale = 'am', query: { status?: string; origin?: string; q?: string; page?: number; size?: number; sort?: string } = {}): Promise<ContentTranslationList> {
    const params = { locale, status: query.status || undefined, origin: query.origin || undefined, q: query.q || undefined, page: query.page ?? 0, size: query.size ?? 25, sort: query.sort || undefined }
    return (await api.get<ContentTranslationList>('/admin/content-translations', { params })).data
  },
  /** Corrects a translation of typed content; an empty one sends it back to the machine. */
  async saveContent(id: string, translation: string): Promise<ContentTranslation> {
    return (await api.put<ContentTranslation>(`/admin/content-translations/${id}`, { translation })).data
  },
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
   * Sends the sentences that have no Amharic anywhere to the AI that translates typed content. It
   * works in the background; `queued` is how many it now has, and the saved list fills as it goes.
   */
  async translateMissing(locale: string, sources: string[]): Promise<{ queued: number; machineConfigured: boolean }> {
    return (await api.post<{ queued: number; machineConfigured: boolean }>('/admin/translations/machine', { locale, sources })).data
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
