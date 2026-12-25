import { describe, it, expect } from 'vitest'
import { exportName, printHtml, sheetOf, toCsv, toText, toXlsx, zip } from './tableExport'

const sheet = sheetOf(['#', 'Name', 'Price'], [[1, 'Merit "Shops", PLC', 1250000.5], [2, '=SUM(A1)', null], [3, 'ሰላም\nline', 0]])

describe('taking a table out of the page', () => {
  it('writes a CSV a spreadsheet reads: quoted, Amharic kept, a formula made harmless', () => {
    const csv = toCsv(sheet)
    expect(csv.charCodeAt(0)).toBe(0xfeff)
    expect(csv.slice(1).split('\r\n').slice(0, 3)).toEqual(['#,Name,Price', '1,"Merit ""Shops"", PLC",1250000.5', "2,'=SUM(A1),"])
    expect(csv).toContain('"ሰላም\nline",0')
    // A negative number is a number, not a formula.
    expect(toCsv(sheetOf(['n'], [[-5]]))).toContain('\r\n-5\r\n')
  })

  it('copies as tab-separated lines', () => {
    expect(toText(sheet).split('\n')).toEqual(['#\tName\tPrice', '1\tMerit "Shops", PLC\t1250000.5', '2\t=SUM(A1)\t', '3\tሰላም line\t0'])
  })

  it('writes an Excel file: a zip of the parts, numbers as numbers, text escaped', () => {
    const bytes = toXlsx(sheetOf(['A', 'B'], [['<b> & "x"', 12]]))
    const text = new TextDecoder().decode(bytes)
    expect(Array.from(bytes.slice(0, 4))).toEqual([0x50, 0x4b, 0x03, 0x04])
    for (const part of ['[Content_Types].xml', '_rels/.rels', 'xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml', 'xl/worksheets/sheet1.xml']) expect(text).toContain(part)
    expect(text).toContain('<c r="B2"><v>12</v></c>')
    expect(text).toContain('&lt;b&gt; &amp; &quot;x&quot;')
    // The end record counts the files.
    const end = new DataView(bytes.buffer, bytes.length - 22)
    expect(end.getUint32(0, true)).toBe(0x06054b50)
    expect(end.getUint16(10, true)).toBe(6)
  })

  it('stores a file with the right checksum', () => {
    const bytes = zip({ 'a.txt': '123456789' })
    // The CRC-32 of "123456789" is the standard check value.
    expect(new DataView(bytes.buffer).getUint32(14, true)).toBe(0xcbf43926)
  })

  it('names the file after the page and the day, and prints a plain table', () => {
    expect(exportName('Users / Admins: all', new Date(2026, 11, 25))).toBe('Users Admins all 2026-12-25')
    expect(exportName('', new Date(2026, 0, 5))).toBe('table 2026-01-05')
    const html = printHtml(sheetOf(['Name'], [['<script>x</script>']]), 'Users')
    expect(html).toContain('<h1>Users</h1>')
    expect(html).toContain('&lt;script&gt;')
    expect(html).not.toContain('<script>')
  })
})
