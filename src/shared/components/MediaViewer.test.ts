import { describe, it, expect, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import MediaViewer from './MediaViewer.vue'

const items = [
  { url: '/api/v1/uploads/buildings/b1/front.jpg', caption: 'Front' },
  { url: '/api/v1/uploads/buildings/b1/lobby.jpg', caption: 'Lobby' },
  { url: '/api/v1/uploads/buildings/b1/walk.mp4' }
]

function mountViewer(props = {}) {
  return mount(MediaViewer, { props: { open: true, items, start: 1, title: 'Merit Piassa Shops', ...props }, attachTo: document.body })
}
const el = (id: string) => document.body.querySelector(`[data-testid="${id}"]`) as HTMLElement | null

describe('MediaViewer', () => {
  afterEach(() => (document.body.innerHTML = ''))

  it('opens above the page at the chosen item, with a close button, and locks the page scroll', async () => {
    const w = mountViewer()
    await nextTick()
    const viewer = el('media-viewer')!
    expect(viewer.className).toContain('z-[120]')
    expect(viewer.parentElement).toBe(document.body)
    expect(el('media-viewer-image')!.getAttribute('src')).toContain('lobby.jpg')
    expect(viewer.textContent).toContain('2 / 3')
    expect(document.body.style.overflow).toBe('hidden')
    el('media-viewer-close')!.click()
    expect(w.emitted('update:open')?.[0]).toEqual([false])
    await w.setProps({ open: false })
    expect(document.body.style.overflow).toBe('')
  })

  it('moves with the arrows and the keyboard, plays a video, and Esc closes only the viewer', async () => {
    const w = mountViewer()
    await nextTick()
    el('media-viewer-next')!.click()
    await nextTick()
    expect(el('media-viewer-video')).not.toBeNull()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
    await nextTick()
    expect(el('media-viewer-image')!.getAttribute('src')).toContain('front.jpg')

    let popUpSawEsc = false
    const popUp = () => (popUpSawEsc = true)
    window.addEventListener('keydown', popUp)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    window.removeEventListener('keydown', popUp)
    expect(w.emitted('update:open')?.[0]).toEqual([false])
    expect(popUpSawEsc).toBe(false)
  })

  it('a swipe moves to the next item', async () => {
    mountViewer({ start: 0 })
    await nextTick()
    const viewer = el('media-viewer')!
    const touch = (type: string, x: number) => {
      const e = new Event(type) as any
      e.changedTouches = [{ clientX: x }]
      viewer.dispatchEvent(e)
    }
    touch('touchstart', 300)
    touch('touchend', 120)
    await nextTick()
    expect(el('media-viewer-image')!.getAttribute('src')).toContain('lobby.jpg')
  })

  it('a tap on the dark backdrop closes it', async () => {
    const w = mountViewer()
    await nextTick()
    el('media-viewer')!.click()
    expect(w.emitted('update:open')?.[0]).toEqual([false])
  })
})
