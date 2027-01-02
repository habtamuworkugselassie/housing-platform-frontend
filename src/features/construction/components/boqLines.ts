/**
 * A draft line's figures while it is typed, as the server will set them: the unit price comes from
 * the line's cost parts when it has any. A preview only: a saved bill shows the server's figures.
 */
type DraftPart = { quantityPerUnit?: number | string | null; rate?: number | string | null }
type DraftLine = { quantity?: number | string | null; unitPrice?: number | string | null; components?: DraftPart[] }

const num = (v: unknown) => Number(v) || 0

export function unitPriceOf(l: DraftLine): number {
  const parts = l.components || []
  if (!parts.length) return num(l.unitPrice)
  return Math.round(parts.reduce((s, p) => s + num(p.quantityPerUnit) * num(p.rate), 0) * 100) / 100
}

export function lineTotal(l: DraftLine): number {
  return num(l.quantity) * unitPriceOf(l)
}
