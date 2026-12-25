/**
 * Taking a table out of the page: copy, CSV, Excel and print. The shared table (`DataTable.vue`)
 * offers these on every list of records; nothing here knows a screen.
 *
 * A sheet is `{ headers: string[], lines: (string | number)[][] }`: what the reader sees, as
 * values. The Excel file is a real .xlsx (a small zip written here, stored without compression),
 * so Excel opens it without a warning and no library is added for it.
 */

/** A value as a cell holds it: a number stays a number, anything else is its text. */
function cell(v) {
  if (v === null || v === undefined) return ''
  if (typeof v === 'number' && Number.isFinite(v)) return v
  return String(v)
}

export function sheetOf(headers, lines) {
  return { headers: headers.map((h) => String(h ?? '')), lines: lines.map((line) => line.map(cell)) }
}

// ---- CSV ----
function csvCell(v) {
  let s = String(v)
  // A cell that starts like a formula is run by a spreadsheet: it is kept as text.
  if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
/** With a byte-order mark, so Excel reads Amharic and other letters as they are. */
export function toCsv(sheet) {
  return '\ufeff' + [sheet.headers, ...sheet.lines].map((line) => line.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

/** Tab-separated, as a spreadsheet takes a paste. */
export function toText(sheet) {
  const flat = (v) => String(v).replace(/[\t\r\n]+/g, ' ')
  return [sheet.headers, ...sheet.lines].map((line) => line.map(flat).join('\t')).join('\n')
}

// ---- Excel (.xlsx) ----
const xml = (v) => String(v).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
function columnName(index) {
  let name = ''
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + ((n - 1) % 26)) + name
  return name
}
function sheetXml(sheet) {
  const row = (line, r, header) =>
    `<row r="${r}">` +
    line
      .map((v, c) => {
        const ref = `${columnName(c)}${r}`
        if (typeof v === 'number') return `<c r="${ref}"><v>${v}</v></c>`
        return `<c r="${ref}" t="inlineStr"${header ? ' s="1"' : ''}><is><t xml:space="preserve">${xml(v)}</t></is></c>`
      })
      .join('') +
    '</row>'
  const widths = sheet.headers
    .map((h, c) => {
      const longest = Math.max(String(h).length, ...sheet.lines.slice(0, 200).map((line) => String(line[c] ?? '').length))
      return `<col min="${c + 1}" max="${c + 1}" width="${Math.min(60, Math.max(8, longest + 2))}" customWidth="1"/>`
    })
    .join('')
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
    (widths ? `<cols>${widths}</cols>` : '') +
    '<sheetData>' +
    row(sheet.headers, 1, true) +
    sheet.lines.map((line, i) => row(line, i + 2, false)).join('') +
    '</sheetData></worksheet>'
  )
}
const XLSX_PARTS = {
  '[Content_Types].xml':
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
  '_rels/.rels':
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
  'xl/workbook.xml':
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels':
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
  // Two cell styles: the usual one, and bold for the first row.
  'xl/styles.xml':
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
    '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    '</styleSheet>'
}

let crcTable = null
function crc32(bytes) {
  if (!crcTable) {
    crcTable = new Uint32Array(256)
    for (let n = 0; n < 256; n++) {
      let c = n
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
      crcTable[n] = c >>> 0
    }
  }
  let crc = 0xffffffff
  for (let i = 0; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}
/** A zip of the files given, stored as they are (no compression). */
export function zip(files) {
  const encoder = new TextEncoder()
  const entries = Object.entries(files).map(([name, content]) => {
    const data = typeof content === 'string' ? encoder.encode(content) : content
    return { name: encoder.encode(name), data, crc: crc32(data) }
  })
  const chunks = []
  const central = []
  let offset = 0
  const header = (signature, e, extra) => {
    const fixed = new DataView(new ArrayBuffer(extra ? 46 : 30))
    let p = 0
    const u16 = (v) => (fixed.setUint16(p, v, true), (p += 2))
    const u32 = (v) => (fixed.setUint32(p, v, true), (p += 4))
    u32(signature)
    if (extra) u16(20) // made by
    u16(20) // needed to read
    u16(0x0800) // names are UTF-8
    u16(0) // stored
    u16(0) // time
    u16(0x21) // date: 1980-01-01
    u32(e.crc)
    u32(e.data.length)
    u32(e.data.length)
    u16(e.name.length)
    u16(0) // extra field
    if (extra) {
      u16(0) // comment
      u16(0) // disk
      u16(0) // internal attributes
      u32(0) // external attributes
      u32(extra.offset)
    }
    return new Uint8Array(fixed.buffer)
  }
  for (const e of entries) {
    const local = header(0x04034b50, e)
    central.push(header(0x02014b50, e, { offset }), e.name)
    chunks.push(local, e.name, e.data)
    offset += local.length + e.name.length + e.data.length
  }
  const centralSize = central.reduce((n, c) => n + c.length, 0)
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, entries.length, true)
  end.setUint16(10, entries.length, true)
  end.setUint32(12, centralSize, true)
  end.setUint32(16, offset, true)
  const all = [...chunks, ...central, new Uint8Array(end.buffer)]
  const out = new Uint8Array(all.reduce((n, c) => n + c.length, 0))
  let at = 0
  for (const c of all) {
    out.set(c, at)
    at += c.length
  }
  return out
}
export function toXlsx(sheet) {
  return zip({ ...XLSX_PARTS, 'xl/worksheets/sheet1.xml': sheetXml(sheet) })
}

// ---- handing it to the reader ----
/** A file name from a title: "Users 2026-12-25". */
export function exportName(title, today = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  const date = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`
  const name = String(title || '')
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return `${name || 'table'} ${date}`
}
export function download(content, name, type) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // An older browser, or a page not allowed the clipboard: the old way.
    const area = document.createElement('textarea')
    area.value = text
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    let done = false
    try {
      done = document.execCommand('copy')
    } catch {
      done = false
    }
    area.remove()
    return done
  }
}
/** The table alone on paper (or saved as a PDF from the print window), in a frame the reader does not see. */
export function printHtml(sheet, title) {
  const line = (cells, tag) => `<tr>${cells.map((v) => `<${tag}${typeof v === 'number' ? ' class="n"' : ''}>${xml(v)}</${tag}>`).join('')}</tr>`
  return (
    `<!doctype html><html><head><meta charset="utf-8"><title>${xml(title)}</title><style>` +
    'body{font:12px/1.4 Roboto,Arial,sans-serif;color:#111;margin:16px}h1{font-size:16px;margin:0 0 4px}p{margin:0 0 12px;color:#555}' +
    'table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:4px 6px;text-align:left;vertical-align:top}' +
    'th{background:#eee}td.n{text-align:right}thead{display:table-header-group}tr{page-break-inside:avoid}' +
    `</style></head><body><h1>${xml(title)}</h1><p>${xml(new Date().toLocaleString())}</p>` +
    `<table><thead>${line(sheet.headers, 'th')}</thead><tbody>${sheet.lines.map((l) => line(l, 'td')).join('')}</tbody></table></body></html>`
  )
}
export function printSheet(sheet, title) {
  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  document.body.appendChild(frame)
  const doc = frame.contentWindow.document
  doc.open()
  doc.write(printHtml(sheet, title))
  doc.close()
  frame.contentWindow.focus()
  frame.contentWindow.print()
  setTimeout(() => frame.remove(), 60000)
}
