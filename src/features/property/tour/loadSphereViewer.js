/**
 * The panorama viewer (@photo-sphere-viewer/core, with three.js under it) is large and only a
 * visitor who starts a tour needs it, so it is fetched then, as its own chunk, never in the main
 * bundle.
 */
export async function loadSphereViewer() {
  const [core] = await Promise.all([import('@photo-sphere-viewer/core'), import('@photo-sphere-viewer/core/index.css')])
  return core.Viewer
}
