import { createSimpleExpression } from '@vue/compiler-dom'

/**
 * Makes every piece of text a person reads translatable, without anyone having to mark it.
 *
 * A page is written in plain English:
 *
 *     <label>First Name</label>          <input placeholder="Search" />
 *
 * and this compiles it as if it had been written
 *
 *     <label>{{ $tr('First Name') }}</label>    <input :placeholder="$tr('Search')" />
 *
 * `$tr` (src/i18n/autoText.js) looks the sentence up in the reader's language and falls back to the
 * English it was given. So text can no longer be "hard-coded": there is nothing to remember and no
 * key to invent. Sentences that have no translation yet are listed, and filled in, in the admin
 * portal under Settings > Translations; the list of every sentence in the app is written at build
 * time to /i18n/strings.json for that screen.
 *
 * Left alone: text already going through {{ }} or a bound attribute, icon names
 * (class="material-icons"), <script>/<style>/<pre>/<code>, anything under an element marked
 * `data-no-translate`, and names that are the same in every language.
 */

/** Attributes a person reads or hears. */
export const READ_ATTRS = new Set(['placeholder', 'title', 'aria-label', 'alt', 'label'])
const SKIP_TAGS = new Set(['script', 'style', 'pre', 'code', 'i18n-t'])
const SAME_EVERYWHERE = [/^https?:\/\//i, /^SHA-\d+$/, /^Ethio Build Connect\.?$/i, /^(Facebook|Instagram|LinkedIn|YouTube|TikTok|Telegram|WhatsApp|Google|OpenStreetMap|Chapa)$/, /^[A-Z0-9 .:/&+-]{1,6}$/]

/** The sentence inside a piece of template text, or '' when there is nothing to translate. */
export function sentenceOf(raw) {
  const text = String(raw || '').replace(/\s+/g, ' ').trim()
  if (!/[A-Za-z]{3,}/.test(text)) return ''
  if (SAME_EVERYWHERE.some((r) => r.test(text))) return ''
  return text
}

/**
 * Written with `_ctx.` already on it: this step runs after the compiler's own step that would add
 * it, and a bare `$tr` in the compiled page would be an unknown name at run time.
 * `|| String` keeps a component usable where `$tr` is not installed (a test that mounts it bare):
 * the text is then simply the English.
 */
const call = (sentence) => `(_ctx.$tr || String)(${JSON.stringify(sentence)})`
const staticAttr = (node, name) => node.props.find((p) => p.type === 6 && p.name === name)
const hasProp = (node, name) => node.props.some((p) => (p.type === 6 && p.name === name) || (p.type === 7 && p.name === name))

/**
 * The compiler step. `seen(sentence, file)` is told every sentence found.
 * Node types of the Vue compiler: 1 element, 2 text, 6 static attribute, 7 directive.
 */
export function autoTranslateTransform(seen = () => {}) {
  const skipped = new WeakSet()
  return (node, context) => {
    const parent = context.parent
    if (node.type === 1) {
      const cls = staticAttr(node, 'class')?.value?.content || ''
      const skip = (parent && skipped.has(parent)) || SKIP_TAGS.has(node.tag) || hasProp(node, 'data-no-translate') || /\bmaterial-(icons|symbols)/.test(cls)
      if (skip) {
        skipped.add(node)
        return
      }
      node.props = node.props.map((p) => {
        if (p.type !== 6 || !READ_ATTRS.has(p.name) || !p.value) return p
        const sentence = sentenceOf(p.value.content)
        if (!sentence) return p
        seen(sentence, context.filename)
        return { type: 7, name: 'bind', rawName: `:${p.name}`, arg: createSimpleExpression(p.name, true, p.loc), exp: createSimpleExpression(call(sentence), false, p.value.loc), modifiers: [], loc: p.loc }
      })
      return
    }
    if (node.type === 2 && parent && parent.type === 1 && !skipped.has(parent)) {
      const sentence = sentenceOf(node.content)
      if (!sentence) return
      seen(sentence, context.filename)
      // Keep the space the text had around it: "Total: {{ n }}" must not become "Total:{{ n }}".
      const lead = /^\s/.test(node.content) ? '" " + ' : ''
      const trail = /\s$/.test(node.content) ? ' + " "' : ''
      context.replaceNode({ type: 5, content: createSimpleExpression(`${lead}${call(sentence)}${trail}`, false, node.loc), loc: node.loc })
    }
  }
}

/**
 * Returns what vite.config.js needs: the compiler step for @vitejs/plugin-vue, and a plugin that
 * publishes the list of sentences (at build time as a file, in development from memory).
 */
export default function autoTranslate() {
  /** sentence -> Set of files it appears in */
  const sentences = new Map()
  const seen = (sentence, file) => {
    if (!sentences.has(sentence)) sentences.set(sentence, new Set())
    if (file) sentences.get(sentence).add(String(file).replace(/^.*\/src\//, 'src/'))
  }
  const manifest = () => JSON.stringify([...sentences.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([text, files]) => ({ text, files: [...files].sort() })))
  return {
    nodeTransform: autoTranslateTransform(seen),
    plugin: {
      name: 'ethio-auto-translate',
      configureServer(server) {
        server.middlewares.use('/i18n/strings.json', (req, res) => {
          res.setHeader('Content-Type', 'application/json')
          res.end(manifest())
        })
      },
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'i18n/strings.json', source: manifest() })
      }
    }
  }
}
