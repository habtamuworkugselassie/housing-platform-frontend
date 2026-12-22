import { describe, it, expect, beforeEach } from 'vitest'
import { createI18n } from 'vue-i18n'
import { applyExpoDates, expoDates, expoPeriod, fillExpo } from './expoDates'
import shipped from './expoDates.default.js'
import i18n, { keepExpoPlaceholders } from '@/i18n'
import en from '@/i18n/locales/en.json'
import am from '@/i18n/locales/am.json'
import autoAm from '@/i18n/auto/am.json'
import { seoByRouteName, amSeoByRouteName } from '@/router/routeSeo'
import { MARKET_OVERVIEW } from '@/features/marketplace/marketOverviewContent'
import fs from 'node:fs'

const FEBRUARY = {
  startDate: '2027-02-20',
  endDate: '2027-02-24',
  texts: {
    expo_dates: '20–24 February 2027',
    expo_month: 'February',
    expo_ethiopian_dates_am: 'የካቲት 13–17, 2019 ዓ.ም'
  }
}

describe('the Expo dates are a setting', () => {
  beforeEach(() => applyExpoDates(shipped))

  it('a text names the date by placeholder and shows the date in force', () => {
    expect(fillExpo('Expo, {{expo_dates}} in {{expo_month}}')).toBe('Expo, 9–13 January 2027 in January')
    applyExpoDates(FEBRUARY)
    expect(fillExpo('Expo, {{expo_dates}} in {{expo_month}}')).toBe('Expo, 20–24 February 2027 in February')
    expect(expoPeriod()).toEqual({ startDate: '2027-02-20T00:00:00+03:00', endDate: '2027-02-24T23:59:59+03:00' })
  })

  it('leaves the dates alone when the server sends none, and a name it does not know', () => {
    applyExpoDates(null)
    applyExpoDates({ startDate: '2027-02-20' })
    expect(expoDates.startDate).toBe('2027-01-09')
    expect(fillExpo('{{expo_unknown}}')).toBe('{{expo_unknown}}')
  })

  it('every translated text is filled by itself', () => {
    expect(i18n.global.t('exhibition.hero.datesValue')).toBe('9–13 January 2027')
    applyExpoDates(FEBRUARY)
    expect(i18n.global.t('exhibition.hero.datesValue')).toBe('20–24 February 2027')
    const amharic = createI18n({ legacy: false, locale: 'am', messages: { am: keepExpoPlaceholders(am) }, postTranslation: (t) => fillExpo(t) })
    expect(amharic.global.t('visitor.factDateValue')).toBe('የካቲት 13–17, 2019 ዓ.ም')
  })

  it('no page writes the date: every placeholder is one the server sends', () => {
    const sources = {
      'locales/en.json': JSON.stringify(en),
      'locales/am.json': JSON.stringify(am),
      'auto/am.json': JSON.stringify(autoAm),
      'routeSeo.js': JSON.stringify([seoByRouteName, amSeoByRouteName]),
      'marketOverviewContent.js': JSON.stringify(MARKET_OVERVIEW),
      'index.html': fs.readFileSync('index.html', 'utf8'),
      'llms.txt': fs.readFileSync('public/llms.txt', 'utf8')
    }
    // The words of the shipped dates, in every form: none may be typed into a text.
    const written = Object.values(shipped.texts).filter((w) => w.length > 6)
    for (const [name, text] of Object.entries(sources)) {
      for (const used of text.match(/\{\{expo_[a-z_]+\}\}/g) || []) {
        expect(Object.keys(shipped.texts), `${name} uses ${used}`).toContain(used.slice(2, -2))
      }
      for (const words of [...written, '9-13 January', 'January 2027']) {
        expect(text.includes(words), `${name} writes the Expo date as "${words}"`).toBe(false)
      }
    }
  })
})
