// Run with `npm run test:unit` (Node's test runner, Node >= 22.18).
import { test } from "node:test"
import assert from "node:assert/strict"
import { parseStreet } from "../src/modules/myparcel/utils/address.ts"

const cases: [string, string | null, ReturnType<typeof parseStreet>][] = [
  ["Kerkstraat 12", null, { street: "Kerkstraat", number: "12", suffix: null, box: null }],
  ["Kerkstraat 12A", null, { street: "Kerkstraat", number: "12", suffix: "A", box: null }],
  ["Kerkstraat 12 hs", null, { street: "Kerkstraat", number: "12", suffix: "hs", box: null }],
  ["Kerkstraat 12-2", null, { street: "Kerkstraat", number: "12", suffix: "2", box: null }],
  ["Meir 50/3", null, { street: "Meir", number: "50", suffix: "3", box: null }],
  ["Meir 50 bus 3", null, { street: "Meir", number: "50", suffix: null, box: "3" }],
  ["Meir 50, bus A", null, { street: "Meir", number: "50", suffix: null, box: "A" }],
  ["Rue de la Loi 16 bte 2", null, { street: "Rue de la Loi", number: "16", suffix: null, box: "2" }],
  ["Meir 50A bus 3", null, { street: "Meir", number: "50", suffix: "A", box: "3" }],
  ["Laan 1940-1945 12", null, { street: "Laan 1940-1945", number: "12", suffix: null, box: null }],
  ["1e Hugo de Grootstraat 12", null, { street: "1e Hugo de Grootstraat", number: "12", suffix: null, box: null }],
  ["10A Downing Street", null, { street: "Downing Street", number: "10", suffix: "A", box: null }],
  ["12", "Kerkstraat", { street: "Kerkstraat", number: "12", suffix: null, box: null }],
  ["Kerkstraat", "12", { street: "Kerkstraat", number: "12", suffix: null, box: null }],
  ["Meir 50", "bus 3", { street: "Meir", number: "50", suffix: null, box: "3" }],
  ["Meir 50", "2de verdiep", { street: "Meir", number: "50", suffix: null, box: null }],
]

for (const [address1, address2, expected] of cases) {
  test(`splits ${JSON.stringify([address1, address2])}`, () => {
    assert.deepEqual(parseStreet(address1, address2), expected)
  })
}

// No house number to find: callers refuse the label rather than guess one.
for (const address1 of ["Meir", "Meir 50 2de verdiep", "Meir 50 achterdeur", ""]) {
  test(`finds no number in ${JSON.stringify(address1)}`, () => {
    assert.equal(parseStreet(address1).number, null)
  })
}
