import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import BuildingMediaEditor from './BuildingMediaEditor.vue'
import api from '@/shared/api/client'
import { dialogs, answerDialog } from '@/shared/dialogs'

vi.mock('@/shared/api/client', async (orig) => {
  const actual = await orig<typeof import('@/shared/api/client')>()
  return { ...actual, default: { post: vi.fn(), delete: vi.fn() } }
})

const photo = (id: string, primary = false) => ({ id, imageUrl: `/api/v1/uploads/buildings/b1/${id}.jpg`, isPrimary: primary })

function mountEditor(images: unknown[] = []) {
  return mount(BuildingMediaEditor, { props: { buildingId: 'b1', modelValue: images } })
}

async function choose(w: ReturnType<typeof mountEditor>, files: File[]) {
  const input = w.find('[data-testid="building-media-input"]')
  Object.defineProperty(input.element, 'files', { value: files, configurable: true })
  await input.trigger('change')
  await flushPromises()
}

describe('BuildingMediaEditor', () => {
  beforeEach(() => vi.clearAllMocks())

  it('uploads the chosen photos and shows what the server returns', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { images: [photo('a', true), photo('b')] } } as never)
    const w = mountEditor()
    expect(w.text()).toContain('No photos yet.')
    await choose(w, [new File(['x'], 'a.jpg', { type: 'image/jpeg' }), new File(['y'], 'b.jpg', { type: 'image/jpeg' })])
    const [url, body] = vi.mocked(api.post).mock.calls[0]
    expect(url).toBe('/buildings/b1/images')
    expect((body as FormData).getAll('files')).toHaveLength(2)
    expect(w.emitted('update:modelValue')?.[0]?.[0]).toHaveLength(2)
  })

  it('shows a refused upload inside the pop-up, and a file over 100 MB is not sent', async () => {
    vi.mocked(api.post).mockRejectedValue({ response: { data: { message: 'File notes.txt must be an image or video' } } })
    const w = mountEditor()
    await choose(w, [new File(['x'], 'notes.txt', { type: 'text/plain' })])
    expect(w.find('[data-testid="building-media-error"]').text()).toContain('must be an image or video')

    const big = new File(['x'], 'huge.mp4', { type: 'video/mp4' })
    Object.defineProperty(big, 'size', { value: 101 * 1024 * 1024 })
    vi.mocked(api.post).mockClear()
    await choose(w, [big])
    expect(api.post).not.toHaveBeenCalled()
    expect(w.find('[data-testid="building-media-error"]').text()).toContain('larger than 100 MB')
  })

  it('removes a photo after asking', async () => {
    vi.mocked(api.delete).mockResolvedValue({ data: { images: [photo('b', true)] } } as never)
    const w = mountEditor([photo('a', true), photo('b')])
    expect(w.text()).toContain('Main')
    await w.find('[data-testid="building-media-remove-a"]').trigger('click')
    await flushPromises()
    answerDialog(dialogs.open.at(-1)!.id, true)
    await flushPromises()
    expect(api.delete).toHaveBeenCalledWith('/buildings/b1/images/a')
    expect(w.emitted('update:modelValue')?.[0]?.[0]).toEqual([photo('b', true)])
  })
})
