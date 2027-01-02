import api from './client'

/**
 * Opens a file that needs the signed-in user's token (private documents are not public URLs).
 * The tab is opened synchronously so mobile browsers don't block it as a pop-up, then pointed at
 * a blob of the downloaded file.
 */
export async function openProtectedFile(path: string, fileName?: string): Promise<void> {
  const tab = typeof window !== 'undefined' ? window.open('', '_blank') : null
  try {
    const response = await api.get(path, { responseType: 'blob' })
    const blob = response.data as Blob
    const url = URL.createObjectURL(blob)
    if (fileName && !shownInBrowser(blob.type)) {
      // A Word, Excel or drawing file cannot be shown: it is saved under its own name, not the
      // blob's meaningless one.
      tab?.close()
      const link = document.createElement('a')
      link.href = url
      link.download = fileName
      document.body.appendChild(link)
      link.click()
      link.remove()
    } else if (tab) tab.location.href = url
    else window.location.assign(url)
    // Give the tab time to load it before releasing the memory.
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  } catch (err) {
    tab?.close()
    throw err
  }
}

/** What a browser shows in a tab; anything else is saved as a file. */
function shownInBrowser(type: string) {
  return /^(image|video|audio|text)\//.test(type) || type === 'application/pdf'
}
