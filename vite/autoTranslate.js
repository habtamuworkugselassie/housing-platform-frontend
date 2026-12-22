import { createCompoundExpression, createSimpleExpression } from '@vue/compiler-dom'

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
 * Text that is written in the script instead (a column's label, a tab's name, an error message, the
 * two halves of `{{ a ? 'One' : 'Two' }}`) reaches the page through `{{ }}` or a bound attribute.
 * Those are compiled as `$trv(value)`: the value is shown in the reader's language when it is a
 * sentence the site knows, and untouched otherwise (a name, a number, something a person typed).
 * So that such a sentence is known, the build also reads the scripts (`scriptSentences`) and lists
 * what a person reads in them.
 *
 * Left alone: values already translated (`$t`, `$tr`, `tr`), icon names
 * (class="material-icons"), <script>/<style>/<pre>/<code>, anything under an element marked
 * `data-no-translate`, and names that are the same in every language.
 */

/** Attributes a person reads or hears. */
export const READ_ATTRS = new Set(['placeholder', 'title', 'aria-label', 'alt', 'label'])
const SKIP_TAGS = new Set(['script', 'style', 'pre', 'code', 'i18n-t'])
const SAME_EVERYWHERE = [/^https?:\/\//i, /^SHA-\d+$/, /^Ethio Build Connect\.?$/i, /^(Facebook|Instagram|LinkedIn|YouTube|TikTok|Telegram|WhatsApp|Google|OpenStreetMap|Chapa|X \/ Twitter)$/, /^[A-Z0-9 .:/&+-]{1,6}$/]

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
/** A value that may be a sentence: shown translated when the site knows it, as it is otherwise. */
const known = (exp) => createCompoundExpression(['(_ctx.$trv || ((v) => v))(', exp, ')'])
const ALREADY = /^\s*(\$tr?|tr?|\$tr[fv]|tr[fv]|\$n|\$d|fillExpo)\(/
/** Given to the translator by hand in a template: its sentence is listed like any other. */
const BY_HAND = /^\s*\$?tr[fv]?\(/
const LITERAL = /(['"`])((?:\\.|(?!\1)[^\\\n])*)\1/g

/** Text a person reads, as opposed to a name used by the code (`PropertyDetails`, `bg-primary-600`). */
function readable(raw) {
  if (raw.includes('${')) return ''
  const sentence = sentenceOf(raw)
  if (!sentence || !/^[A-Z]/.test(sentence) || !/[a-z]/.test(sentence)) return ''
  if (!sentence.includes(' ') && /[a-z][A-Z]|[_/]/.test(sentence)) return ''
  return sentence
}

/** The sentences written as text inside a template expression: `a ? 'One' : 'Two'` holds two. */
export function literalsOf(source) {
  return [...String(source || '').matchAll(LITERAL)].map((m) => readable(m[2])).filter(Boolean)
}

/** Names under which a script holds text for the page, and the values a message is kept in. */
const TEXT_KEY = /\b(label|title|text|placeholder|description|message|hint|subtitle|heading|tooltip|emptyText|caption|help|note|cta|body|tagline|confirmLabel|cancelLabel)\s*:\s*(['"`])((?:\\.|(?!\2)[^\\\n])*)\2/g
const TEXT_VALUE = /\b\w*(?:[Ee]rror|[Mm]essage|[Nn]otice|[Hh]int|[Ww]arning)(?:\.value)?\s*=\s*(?:[^;\n]*?\|\|\s*)?(['"`])((?:\\.|(?!\1)[^\\\n])*)\1/g
const TR_CALL = /\b(?:tr|trf|trv|say)\(\s*(['"`])((?:\\.|(?!\1)[^\\\n])*)\1/g

/** A whole sentence anywhere in a script: two words or more, and not class names or a drawing's path. */
const PLAIN = /(['"`])((?:\\.|(?!\1)[^\\\n])*)\1/g
const NOT_TEXT = /\b(text|bg|border|px|py|flex|grid|rounded|font|items|justify|hover|gap|ring|shadow|max|min)-|^M\d|\d[a-z]-?\d|^\w+\/\d/
const NOT_FOR_THE_PAGE = /console\.|new Error\(|throw |\$t\(|\bt\(|^\s*import\b|\bimport\(/

/**
 * The sentences a script holds for the page: a label, a title, a message, anything given to `tr()`,
 * and any whole sentence written in it. `source` is a .js/.ts file or a whole .vue file (only its
 * scripts are read). A sentence with a value inside is written `trf('Delete {name}?', { name })`.
 */
export function scriptSentences(source, file = '') {
  let code = String(source || '')
  if (file.endsWith('.vue')) code = [...code.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n')
  // A file of nothing but page text says so, and single words in it are listed too.
  const everything = /@translate-everything\b/.test(code)
  code = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
  const unquote = (t) => t.replace(/\\(['"`])/g, '$1')
  const found = []
  for (const m of code.matchAll(TEXT_KEY)) found.push(readable(unquote(m[3])))
  for (const m of code.matchAll(TEXT_VALUE)) found.push(readable(unquote(m[2])))
  for (const m of code.matchAll(TR_CALL)) if (!m[2].includes('${')) found.push(sentenceOf(unquote(m[2])))
  for (const line of code.split('\n')) {
    if (NOT_FOR_THE_PAGE.test(line)) continue
    for (const m of line.matchAll(PLAIN)) {
      const sentence = readable(unquote(m[2]))
      if (sentence && (everything || /[A-Za-z]{2,}[ ,.:;!?'’]+[A-Za-z]{2,}/.test(sentence)) && !NOT_TEXT.test(sentence)) found.push(sentence)
    }
  }
  return [...new Set(found.filter(Boolean))]
}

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
        // :label="tab.label" -- a value from the script, translated when it is a known sentence.
        if (p.type === 7 && p.name === 'bind' && p.exp && BY_HAND.test(p.exp.loc?.source || '')) literalsOf(p.exp.loc.source).forEach((s) => seen(s, context.filename))
        if (p.type === 7 && p.name === 'bind' && p.arg?.isStatic && READ_ATTRS.has(p.arg.content) && p.exp && !ALREADY.test(p.exp.loc?.source || '')) {
          literalsOf(p.exp.loc?.source).forEach((s) => seen(s, context.filename))
          return { ...p, exp: known(p.exp) }
        }
        if (p.type !== 6 || !READ_ATTRS.has(p.name) || !p.value) return p
        const sentence = sentenceOf(p.value.content)
        if (!sentence) return p
        seen(sentence, context.filename)
        return { type: 7, name: 'bind', rawName: `:${p.name}`, arg: createSimpleExpression(p.name, true, p.loc), exp: createSimpleExpression(call(sentence), false, p.value.loc), modifiers: [], loc: p.loc }
      })
      return
    }
    // {{ row.label }} -- the same for a value shown as text.
    if (node.type === 5 && BY_HAND.test(node.content.loc?.source || '')) literalsOf(node.content.loc.source).forEach((s) => seen(s, context.filename))
    if (node.type === 5 && !(parent && skipped.has(parent)) && !ALREADY.test(node.content.loc?.source || '')) {
      literalsOf(node.content.loc?.source).forEach((s) => seen(s, context.filename))
      node.content = known(node.content)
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
 * Whether a file's scripts are read for sentences. Not the tests, not the dictionaries, and not the
 * page titles, which have their own Amharic in router/routeSeo.js (checked by everySentence.test.js).
 */
export function holdsPageText(file) {
  return /(^|\/)src\/.*\.(vue|js|ts)$/.test(file) && !/\.(test|spec)\.|\/i18n\/|\/test\/|\/router\/(routeSeo|index)\.js$/.test(file)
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
      enforce: 'pre',
      transform(code, id) {
        const file = id.split('?')[0]
        if (!holdsPageText(file)) return null
        for (const sentence of scriptSentences(code, file)) seen(sentence, file)
        return null
      },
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
