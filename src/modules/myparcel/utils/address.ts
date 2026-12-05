export type ParsedStreet = {
  street: string
  number: string | null
  suffix: string | null
  /** Belgian box ("bus 3", "bte 2"); MyParcel's `box_number`. */
  box: string | null
}

// A Belgian box after the house number: "bus 3", "bte 2", "boîte A", and
// the short "b3", "b. 3", "B-3" (digits only, so "12 bis" stays a suffix).
const BOX = String.raw`(?:(?:bus|bte|boite|boîte|box)\.?\s*-?\s*([a-z0-9]+)|b\.?\s*-?\s*(\d+))`
const TRAILING_BOX = new RegExp(String.raw`[\s/]+${BOX}$`, "i")
const BOX_ONLY = new RegExp(String.raw`^${BOX}$`, "i")
// Number last: "Kerkstraat 10", "10A", "10 hs", "10-2", "50/3". The street
// may contain digits ("Laan 1940 12", "1e Hugo de Grootstraat 12").
const NUMBER_LAST = /^(.*?\p{L}.*?)\s+(\d+)(?:\s*[-/]\s*([a-z0-9]{1,4})|\s*([a-z]{1,3}))?$/iu
// Number first: "10A Downing Street", "50 Meir".
const NUMBER_FIRST = /^(\d+)\s*([a-z]{1,3})?\s+(.*\p{L}.*)$/iu

const clean = (value?: string | null) =>
  (value || "").replace(/,/g, " ").replace(/\s+/g, " ").trim()

// The one line to split: address_1, plus address_2 when it holds the number
// ("12" + "Kerkstraat", "Kerkstraat" + "12") or the box ("Meir 50" + "bus 3").
// Any other address_2 ("2de verdiep") is not part of the street.
const streetLine = (address1?: string | null, address2?: string | null) => {
  const line1 = clean(address1)
  const line2 = clean(address2)
  if (!line2) return line1
  if (/^\d+\S{0,5}$/.test(line1)) return `${line2} ${line1}`
  if (!/\d/.test(line1) || BOX_ONLY.test(line2)) return `${line1} ${line2}`
  return line1
}

// Street, number and suffix of a line without a box, or null without a number.
const splitNumber = (line: string) => {
  const last = line.match(NUMBER_LAST)
  if (last) return { street: last[1], number: last[2], suffix: last[3] || last[4] || null }
  const first = line.match(NUMBER_FIRST)
  if (first) return { street: first[3], number: first[1], suffix: first[2] || null }
  return null
}

/**
 * Splits a Medusa address into MyParcel's street, number, suffix and box.
 * `number` is null when no house number can be found, so callers can refuse
 * to create a label instead of guessing one.
 */
export function parseStreet(address1?: string | null, address2?: string | null): ParsedStreet {
  const line = streetLine(address1, address2)
  const boxMatch = line.match(TRAILING_BOX)
  if (boxMatch) {
    const split = splitNumber(line.slice(0, boxMatch.index))
    if (split) return { ...split, box: boxMatch[1] || boxMatch[2] }
  }
  // No box, or what looked like one was the number of a street such as
  // "De Bus 12".
  const split = splitNumber(line)
  return split ? { ...split, box: null } : { street: line, number: null, suffix: null, box: null }
}
