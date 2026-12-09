/* Adds a legacy TrueType `kern` table to an OpenType/CFF file.
   This is deliberately basic: proof-scale pair kerning, not GPOS. */

const KERN_TAG = 'kern'

// The count that actually lands in a built proof font: 28 pairs are defined
// below, but ['r', ','] is dropped by injectKernTable because ',' is not in
// the 65-character proof set. '.' resolves to the 'period' glyph, so
// ['r', '.'] lands. Display copy should use this, not a literal.
export const INJECTED_KERN_PAIRS = 27

export const KERNING_PAIRS = [
  ['A', 'V', -58], ['A', 'W', -46], ['A', 'T', -62], ['A', 'Y', -58],
  ['L', 'T', -68], ['L', 'V', -62], ['L', 'W', -52], ['L', 'Y', -66],
  ['P', 'A', -46], ['F', 'A', -42], ['T', 'A', -62], ['T', 'o', -44],
  ['V', 'A', -58], ['V', 'o', -36], ['W', 'A', -46], ['W', 'o', -28],
  ['Y', 'A', -58], ['Y', 'o', -42], ['T', 'a', -50], ['T', 'e', -38],
  ['a', 'v', -34], ['a', 'w', -28], ['a', 'y', -32],
  ['l', 't', -26], ['l', 'v', -28], ['l', 'y', -28],
  ['r', '.', -24], ['r', ',', -24],
]

function tagAt(view, offset) {
  return String.fromCharCode(view.getUint8(offset), view.getUint8(offset + 1), view.getUint8(offset + 2), view.getUint8(offset + 3))
}

function align4(value) {
  return (value + 3) & ~3
}

function tableChecksum(bytes, offset, length) {
  let sum = 0
  for (let i = 0; i < length; i += 4) {
    const a = bytes[offset + i] || 0
    const b = bytes[offset + i + 1] || 0
    const c = bytes[offset + i + 2] || 0
    const d = bytes[offset + i + 3] || 0
    sum = (sum + (((a << 24) | (b << 16) | (c << 8) | d) >>> 0)) >>> 0
  }
  return sum >>> 0
}

function searchFields(count) {
  const entrySelector = Math.floor(Math.log2(count))
  const searchRange = 16 * 2 ** entrySelector
  return { searchRange, entrySelector, rangeShift: count * 16 - searchRange }
}

// Glyph names are not always the raw character: the engine names '.' as
// 'period', '-' as 'hyphen' and ' ' as 'space' (glyphs.js). Look pairs up
// by glyph name, or ['r', '.'] silently drops alongside ['r', ','].
const GLYPH_NAME_OVERRIDES = { '.': 'period', '-': 'hyphen', ' ': 'space' }
const glyphName = (char) => GLYPH_NAME_OVERRIDES[char] || char

function kernTable(glyphOrder, customPairs = {}) {
  const pairs = []
  const allPairs = [...KERNING_PAIRS, ...Object.entries(customPairs).map(([key, value]) => [key[0], key[1], Number(value)]).filter((pair) => pair[0] && pair[1] && Number.isFinite(pair[2]))]
  for (const [left, right, value] of allPairs) {
    const leftId = glyphOrder.indexOf(glyphName(left))
    const rightId = glyphOrder.indexOf(glyphName(right))
    if (leftId > 0 && rightId > 0) pairs.push({ left: leftId, right: rightId, value })
  }
  pairs.sort((a, b) => a.left - b.left || a.right - b.right)
  const nPairs = pairs.length
  const subLength = 14 + nPairs * 6
  const data = new Uint8Array(4 + subLength)
  const view = new DataView(data.buffer)
  view.setUint16(0, 0) // kern version
  view.setUint16(2, 1) // one subtable
  view.setUint16(4, 0) // subtable version
  view.setUint16(6, subLength)
  view.setUint16(8, 1) // horizontal, format 0
  view.setUint16(10, nPairs)
  const pairSelector = Math.floor(Math.log2(nPairs || 1))
  const pairRange = 6 * 2 ** pairSelector
  view.setUint16(12, pairRange)
  view.setUint16(14, pairSelector)
  view.setUint16(16, nPairs * 6 - pairRange)
  let cursor = 18
  for (const pair of pairs) {
    view.setUint16(cursor, pair.left)
    view.setUint16(cursor + 2, pair.right)
    view.setInt16(cursor + 4, pair.value)
    cursor += 6
  }
  return { data, pairs: nPairs }
}

export function injectKernTable(arrayBuffer, glyphs, customPairs = {}) {
  const original = new Uint8Array(arrayBuffer)
  const view = new DataView(original.buffer, original.byteOffset, original.byteLength)
  const numTables = view.getUint16(4)
  const originalRecords = []
  for (let i = 0; i < numTables; i += 1) {
    const offset = 12 + i * 16
    originalRecords.push({
      tag: tagAt(view, offset),
      offset: view.getUint32(offset + 8),
      length: view.getUint32(offset + 12),
    })
  }
  if (originalRecords.some((record) => record.tag === KERN_TAG)) {
    return { buffer: arrayBuffer, pairs: 0 }
  }

  const glyphOrder = glyphs.map((glyph) => glyph.name)
  const { data: kernData, pairs } = kernTable(glyphOrder, customPairs)
  const tables = originalRecords.map((record) => ({
    tag: record.tag,
    data: original.slice(record.offset, record.offset + record.length),
  }))
  tables.push({ tag: KERN_TAG, data: kernData })
  tables.sort((a, b) => (a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0))

  let nextOffset = align4(12 + tables.length * 16)
  for (const table of tables) {
    table.offset = nextOffset
    table.length = table.data.length
    nextOffset = align4(nextOffset + table.length)
  }
  const output = new Uint8Array(nextOffset)
  const outView = new DataView(output.buffer)
  output.set(original.slice(0, 4), 0)
  const header = searchFields(tables.length)
  outView.setUint16(4, tables.length)
  outView.setUint16(6, header.searchRange)
  outView.setUint16(8, header.entrySelector)
  outView.setUint16(10, header.rangeShift)

  for (let i = 0; i < tables.length; i += 1) {
    const table = tables[i]
    const recordOffset = 12 + i * 16
    for (let c = 0; c < 4; c += 1) outView.setUint8(recordOffset + c, table.tag.charCodeAt(c))
    outView.setUint32(recordOffset + 8, table.offset)
    outView.setUint32(recordOffset + 12, table.length)
    output.set(table.data, table.offset)
  }

  const head = tables.find((table) => table.tag === 'head')
  if (!head) throw new Error('Cannot add kerning: head table missing')
  output.fill(0, head.offset + 8, head.offset + 12)

  for (const table of tables) {
    table.checksum = tableChecksum(output, table.offset, table.length)
  }
  for (let i = 0; i < tables.length; i += 1) {
    outView.setUint32(12 + i * 16 + 4, tables[i].checksum)
  }

  let fontSum = 0
  for (let i = 0; i < output.length; i += 4) {
    const a = output[i] || 0
    const b = output[i + 1] || 0
    const c = output[i + 2] || 0
    const d = output[i + 3] || 0
    fontSum = (fontSum + (((a << 24) | (b << 16) | (c << 8) | d) >>> 0)) >>> 0
  }
  const adjustment = (0xb1b0afba - fontSum) >>> 0
  outView.setUint32(head.offset + 8, adjustment)

  return { buffer: output.buffer, pairs }
}
