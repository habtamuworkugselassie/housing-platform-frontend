/**
 * Room sizes a company wrote into a property's description ("kitchen 10 m², master bedroom 17 m²"),
 * read out so the page can show them as a table. Nothing is invented: a description that does not
 * list at least three sizes gives an empty list, and the page shows the description alone.
 *
 * Returns [{ label: 'Kitchen', sizes: [10] }, { label: 'Bedrooms', sizes: [12, 11] }, ...].
 */
const SIZE = /(\d{1,4}(?:[.,]\d{1,2})?)\s*(?:m²|m2|sq\.?\s?m|sqm)(?![A-Za-z])/gi
const FILLER = /^(?:(?:and|a|an|the|one|two|three|four|plus|its|their|also)(?:\s+|$))+/i
const TAIL = /\s+(?:of|is|are|at|about|approximately|measuring)$/i

export function areaBreakdown(description) {
  const out = []
  for (const sentence of String(description || '').split(/(?<=[.!?])\s+|\n+/)) {
    let from = 0
    for (const m of sentence.matchAll(SIZE)) {
      // The words between the previous size (or punctuation) and this one name the room.
      let label = sentence.slice(from, m.index)
      from = m.index + m[0].length
      label = label.split(/[,;:()]/).pop()
      label = label.split(/\b(?:with|including|plus)\b/i).pop()
      label = label.replace(/\s+/g, ' ').trim().replace(FILLER, '').replace(TAIL, '').trim()
      const size = Number(m[1].replace(',', '.'))
      if (!label) {
        // "bedrooms of 12 m² and 11 m²": the second size belongs to the same rooms.
        if (out.length) out[out.length - 1].sizes.push(size)
        continue
      }
      if (label.split(' ').length > 4 || !/^[A-Za-z]/.test(label)) continue
      out.push({ label: label.charAt(0).toUpperCase() + label.slice(1), sizes: [size] })
    }
  }
  return out.length >= 3 ? out : []
}
