import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import VirtualTourViewer from './VirtualTourViewer.vue'

const viewers: any[] = []
const Viewer = vi.fn(function (this: any, config: any) {
  this.config = config
  this.listeners = {} as Record<string, () => void>
  this.addEventListener = vi.fn((type: string, fn: () => void) => (this.listeners[type] = fn))
  this.setPanorama = vi.fn(() => Promise.resolve(true))
  this.destroy = vi.fn()
  viewers.push(this)
})
vi.mock('../tour/loadSphereViewer', () => ({ loadSphereViewer: vi.fn(async () => Viewer) }))
import { loadSphereViewer } from '../tour/loadSphereViewer'

const global = { mocks: { $tr: (s: string) => s } }
const scene = (id: string, title: string, sortOrder: number) => ({ id, title, sortOrder, imageUrl: `/api/v1/uploads/properties/p1/${id}.jpg`, initialYaw: null })

describe('VirtualTourViewer', () => {
  beforeEach(() => {
    viewers.length = 0
    vi.clearAllMocks()
  })

  it('shows the scenes in the panorama viewer, first room first, and switches room from the chips', async () => {
    const tour = { externalUrl: null, scenes: [{ ...scene('b', 'Kitchen', 1), initialYaw: 90 }, scene('a', 'Living room', 0)] }
    const w = mount(VirtualTourViewer, { props: { tour }, attachTo: document.body, global })
    await flushPromises()
    expect(w.attributes('data-mode')).toBe('scenes')
    expect(loadSphereViewer).toHaveBeenCalledTimes(1)
    expect(viewers).toHaveLength(1)
    expect(viewers[0].config.panorama).toContain('/a.jpg')
    expect(viewers[0].config.container).toBe(w.find('[data-testid="tour-sphere"]').element)
    expect(w.find('iframe').exists()).toBe(false)

    viewers[0].listeners.ready()
    await flushPromises()
    expect(w.find('[data-testid="tour-hint"]').text()).toContain('Drag to look around')

    const chips = w.findAll('[role="tab"]')
    expect(chips.map((c) => c.text())).toEqual(['Living room', 'Kitchen'])
    await w.find('[data-testid="tour-chip-b"]').trigger('click')
    await flushPromises()
    expect(viewers[0].setPanorama).toHaveBeenCalledWith(expect.stringContaining('/b.jpg'), expect.objectContaining({ caption: 'Kitchen', position: { yaw: Math.PI / 2, pitch: 0 } }))
    w.unmount()
    expect(viewers[0].destroy).toHaveBeenCalled()
  })

  it('shows a tour hosted on an allowed website in an iframe, without loading the panorama viewer', async () => {
    const w = mount(VirtualTourViewer, { props: { tour: { externalUrl: 'https://youtu.be/dQw4w9WgXcQ', scenes: [] } }, global })
    await flushPromises()
    expect(w.attributes('data-mode')).toBe('external')
    const iframe = w.find('[data-testid="tour-iframe"]')
    expect(iframe.attributes('src')).toBe('https://www.youtube.com/embed/dQw4w9WgXcQ')
    expect(iframe.attributes('allow')).toBe('fullscreen; xr-spatial-tracking; gyroscope; accelerometer')
    expect(loadSphereViewer).not.toHaveBeenCalled()
  })

  it('never frames a link to a host that is not allowed', async () => {
    const w = mount(VirtualTourViewer, { props: { tour: { externalUrl: 'https://example.com/tour', scenes: [] } }, global })
    await flushPromises()
    expect(w.attributes('data-mode')).toBe('none')
    expect(w.find('iframe').exists()).toBe(false)
    expect(w.find('[data-testid="tour-empty"]').exists()).toBe(true)
  })

  it('offers the hosted tour as a last chip when there are scenes too', async () => {
    const tour = { externalUrl: 'https://kuula.co/share/abc', scenes: [scene('a', 'Living room', 0)] }
    const w = mount(VirtualTourViewer, { props: { tour }, attachTo: document.body, global })
    await flushPromises()
    expect(w.find('iframe').exists()).toBe(false)
    await w.find('[data-testid="tour-chip-external"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="tour-iframe"]').attributes('src')).toBe('https://kuula.co/share/abc')
    expect(viewers[0].destroy).toHaveBeenCalled()
    w.unmount()
  })

  it('says so, with a retry, when the panorama code cannot load', async () => {
    vi.mocked(loadSphereViewer).mockRejectedValueOnce(new Error('offline'))
    const w = mount(VirtualTourViewer, { props: { tour: { externalUrl: null, scenes: [scene('a', 'Living room', 0)] } }, attachTo: document.body, global })
    await flushPromises()
    expect(w.find('[data-testid="tour-error"]').text()).toContain('could not be loaded')
    await w.find('[data-testid="tour-error"] button').trigger('click')
    await flushPromises()
    expect(viewers).toHaveLength(1)
    w.unmount()
  })
})
