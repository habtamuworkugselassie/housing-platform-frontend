import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import PropertyTourEditor from './PropertyTourEditor.vue'
import { tourApi } from '../api/tour.api'
import { answerDialog, dialogs } from '@/shared/dialogs'

vi.mock('../api/tour.api', async (orig) => {
  const actual: any = await orig()
  const mocked = { get: vi.fn(), addScene: vi.fn(), updateScene: vi.fn(), removeScene: vi.fn(), setExternalUrl: vi.fn() }
  // The editor asks for the API of its kind (a property's or a building's); both are this mock.
  return { ...actual, tourApi: mocked, tourApiFor: () => mocked }
})
vi.mock('../tour/loadSphereViewer', () => ({ loadSphereViewer: vi.fn(async () => function () { return { addEventListener() {}, destroy() {} } }) }))

const global = { mocks: { $tr: (s: string) => s } }
const scene = (id: string, title: string, sortOrder: number) => ({ id, title, sortOrder, imageUrl: `/u/${id}.jpg`, initialYaw: null })
const tour = (scenes = [scene('a', 'Living room', 0), scene('b', 'Kitchen', 1)], externalUrl: string | null = null) => ({ externalUrl, scenes })

async function mountEditor() {
  const w = mount(PropertyTourEditor, { props: { propertyId: 'p1' }, global })
  await flushPromises()
  return w
}
function pick(w: any, file: File) {
  const input = w.find('[data-testid="tour-new-file"]')
  Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
  return input.trigger('change')
}

describe('PropertyTourEditor (portal)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    dialogs.open.splice(0)
  })

  it('lists the rooms in order', async () => {
    vi.mocked(tourApi.get).mockResolvedValue(tour([scene('b', 'Kitchen', 1), scene('a', 'Living room', 0)]))
    const w = await mountEditor()
    const rows = w.findAll('[data-testid^="tour-scene-title-"]')
    expect(rows.map((r) => (r.element as HTMLInputElement).value)).toEqual(['Living room', 'Kitchen'])
  })

  it('uploads a room with its name and shows the tour the server answers with', async () => {
    vi.mocked(tourApi.get).mockResolvedValue(tour([]))
    vi.mocked(tourApi.addScene).mockResolvedValue(tour([scene('n', 'Bedroom', 0)]))
    const w = await mountEditor()
    expect(w.find('[data-testid="tour-no-scenes"]').exists()).toBe(true)
    await w.find('[data-testid="tour-new-title"]').setValue('Bedroom')
    const file = new File(['x'], 'pano.jpg', { type: 'image/jpeg' })
    await pick(w, file)
    await w.find('[data-testid="tour-upload"]').trigger('click')
    await flushPromises()
    expect(tourApi.addScene).toHaveBeenCalledWith('p1', file, 'Bedroom')
    expect(w.find('[data-testid="tour-scene-n"]').exists()).toBe(true)
  })

  it('refuses a file over 25 MB or not a photo before sending, and asks for a room name', async () => {
    vi.mocked(tourApi.get).mockResolvedValue(tour([]))
    const w = await mountEditor()
    const big = new File(['x'], 'big.jpg', { type: 'image/jpeg' })
    Object.defineProperty(big, 'size', { value: 26 * 1024 * 1024 })
    await pick(w, big)
    expect(w.find('[data-testid="tour-editor-error"]').text()).toContain('larger than 25 MB')
    expect(w.find('[data-testid="tour-upload"]').attributes('disabled')).toBeDefined()
    await pick(w, new File(['x'], 'a.pdf', { type: 'application/pdf' }))
    expect(w.find('[data-testid="tour-editor-error"]').text()).toContain('JPG, PNG or WebP')
    await pick(w, new File(['x'], 'ok.jpg', { type: 'image/jpeg' }))
    await w.find('[data-testid="tour-upload"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="tour-editor-error"]').text()).toContain('Give the room a name')
    expect(tourApi.addScene).not.toHaveBeenCalled()
  })

  it("shows the server's reason inside the editor when an upload is refused", async () => {
    vi.mocked(tourApi.get).mockResolvedValue(tour([]))
    vi.mocked(tourApi.addScene).mockRejectedValue({ response: { status: 400, data: { message: 'A 360° photo is twice as wide as it is high (for example 6000 × 3000).' } } })
    const w = await mountEditor()
    await w.find('[data-testid="tour-new-title"]').setValue('Hall')
    await pick(w, new File(['x'], 'sq.jpg', { type: 'image/jpeg' }))
    await w.find('[data-testid="tour-upload"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="tour-editor-error"]').text()).toContain('twice as wide as it is high')
  })

  it('renames a room', async () => {
    vi.mocked(tourApi.get).mockResolvedValue(tour())
    vi.mocked(tourApi.updateScene).mockResolvedValue(tour([scene('a', 'Lounge', 0), scene('b', 'Kitchen', 1)]))
    const w = await mountEditor()
    await w.find('[data-testid="tour-scene-title-a"]').setValue('Lounge')
    await w.find('[data-testid="tour-scene-rename-a"]').trigger('click')
    await flushPromises()
    expect(tourApi.updateScene).toHaveBeenCalledWith('p1', 'a', { title: 'Lounge' })
    expect(w.find('[data-testid="tour-scene-rename-a"]').exists()).toBe(false)
  })

  it('moves a room down with one change: its new place', async () => {
    vi.mocked(tourApi.get).mockResolvedValue(tour())
    vi.mocked(tourApi.updateScene).mockResolvedValue(tour([scene('b', 'Kitchen', 0), scene('a', 'Living room', 1)]))
    const w = await mountEditor()
    expect(w.find('[data-testid="tour-scene-up-a"]').attributes('disabled')).toBeDefined()
    await w.find('[data-testid="tour-scene-down-a"]').trigger('click')
    await flushPromises()
    expect(tourApi.updateScene).toHaveBeenCalledTimes(1)
    expect(tourApi.updateScene).toHaveBeenCalledWith('p1', 'a', { sortOrder: 1 })
    const rows = w.findAll('[data-testid^="tour-scene-title-"]')
    expect(rows.map((r) => (r.element as HTMLInputElement).value)).toEqual(['Kitchen', 'Living room'])
  })

  it("deletes a room after the app's own confirmation", async () => {
    vi.mocked(tourApi.get).mockResolvedValue(tour())
    vi.mocked(tourApi.removeScene).mockResolvedValue(tour([scene('b', 'Kitchen', 0)]))
    const w = await mountEditor()
    await w.find('[data-testid="tour-scene-delete-a"]').trigger('click')
    expect(dialogs.open).toHaveLength(1)
    expect(dialogs.open[0].message).toContain('Living room')
    answerDialog(dialogs.open[0].id, true)
    await flushPromises()
    expect(tourApi.removeScene).toHaveBeenCalledWith('p1', 'a')
    expect(w.find('[data-testid="tour-scene-a"]').exists()).toBe(false)
  })

  it('saves an allowed tour link, refuses any other, and removes it', async () => {
    vi.mocked(tourApi.get).mockResolvedValue(tour([]))
    vi.mocked(tourApi.setExternalUrl).mockImplementation(async (_id: string, url: string | null) => tour([], url))
    const w = await mountEditor()
    await w.find('[data-testid="tour-link"]').setValue('https://example.com/my-tour')
    await w.find('[data-testid="tour-link-save"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="tour-editor-error"]').text()).toContain('Kuula, Matterport')
    expect(tourApi.setExternalUrl).not.toHaveBeenCalled()

    await w.find('[data-testid="tour-link"]').setValue('https://kuula.co/share/abc')
    await w.find('[data-testid="tour-link-save"]').trigger('click')
    await flushPromises()
    expect(tourApi.setExternalUrl).toHaveBeenCalledWith('p1', 'https://kuula.co/share/abc')
    expect(w.find('[data-testid="tour-editor-error"]').exists()).toBe(false)

    await w.find('[data-testid="tour-link-clear"]').trigger('click')
    await flushPromises()
    expect(tourApi.setExternalUrl).toHaveBeenLastCalledWith('p1', null)
    expect((w.find('[data-testid="tour-link"]').element as HTMLInputElement).value).toBe('')
  })

  it('shows a load failure inside the editor', async () => {
    vi.mocked(tourApi.get).mockRejectedValue({ response: { status: 500 } })
    const w = await mountEditor()
    expect(w.find('[data-testid="tour-editor-error"]').text()).toContain('could not be loaded')
  })
})
