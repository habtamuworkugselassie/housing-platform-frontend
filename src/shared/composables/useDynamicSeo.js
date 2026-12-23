import { useSeoMeta, useHead } from '@unhead/vue'
import { computed, onUnmounted } from 'vue'
import { titleInReadersLanguage, onAmharicPage, claimTitle, releaseTitle } from '@/router/pageTitle'
import { defaultSeo, amDefaultSeo } from '@/router/routeSeo'
import { getPublicSiteUrl, resolveAbsoluteMediaUrl, truncateMetaDescription } from '@/utils/seo'

const defaultTitle = () => (onAmharicPage() ? amDefaultSeo : defaultSeo).title

export function useDynamicSeo(options) {
  claimTitle()
  onUnmounted(releaseTitle)
  // A title a page composes ("Rebar 12mm - Abay | Ethio Build Connect") in the reader's language.
  const pageTitle = computed(() => titleInReadersLanguage(options.value.title || defaultTitle()))
  useSeoMeta({
    title: computed(() => pageTitle.value),
    description: computed(() => truncateMetaDescription(options.value.description)),
    ogTitle: computed(() => pageTitle.value),
    ogDescription: computed(() => truncateMetaDescription(options.value.description)),
    ogImage: computed(() => resolveAbsoluteMediaUrl(options.value.imageUrl) || `${getPublicSiteUrl()}/images/branding/ethio-build-connect-banner.png`),
    ogUrl: computed(() => options.value.pagePath ? `${getPublicSiteUrl()}${options.value.pagePath}` : getPublicSiteUrl()),
    twitterCard: 'summary_large_image',
    twitterTitle: computed(() => pageTitle.value),
    twitterDescription: computed(() => truncateMetaDescription(options.value.description)),
    twitterImage: computed(() => resolveAbsoluteMediaUrl(options.value.imageUrl) || `${getPublicSiteUrl()}/images/branding/ethio-build-connect-banner.png`),
  })

  // Canonical Link
  useHead({
    link: [
      {
        rel: 'canonical',
        href: computed(() => options.value.pagePath ? `${getPublicSiteUrl()}${options.value.pagePath}` : getPublicSiteUrl())
      }
    ]
  })
}
