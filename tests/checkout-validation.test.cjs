const test = require('node:test')
const assert = require('node:assert/strict')
const ts = require('typescript')
const fs = require('node:fs')
const path = require('node:path')
const { runInNewContext } = require('node:vm')
const source = fs.readFileSync(path.join(__dirname, '../src/lib/checkout-validation.ts'), 'utf8')
const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText
const exported = {}
runInNewContext(output, { exports: exported, URL, Set })
const { parsePriceIds, checkoutOrigin } = exported

test('valid cart', () => {
  assert.deepEqual(Array.from(parsePriceIds({ itemsData: [{ priceId: 'price_Ab12' }] })), ['price_Ab12'])
})
test('rejects malformed, empty, oversized, duplicate and non-price inputs', () => {
  for (const input of [null, {}, { itemsData: [] }, { itemsData: [null] },
    { itemsData: [{ priceId: '../other' }] }, { itemsData: [{ priceId: 42 }] },
    { itemsData: [{ priceId: 'price_a' }, { priceId: 'price_a' }] },
    { itemsData: Array.from({ length: 21 }, (_, i) => ({ priceId: 'price_' + i })) }]) {
    assert.equal(parsePriceIds(input), null)
  }
})
test('production return origin must be explicit, HTTPS and origin-only', () => {
  assert.equal(checkoutOrigin('https://shop.example/', true), 'https://shop.example')
  assert.equal(checkoutOrigin(undefined, false), 'http://localhost:3000')
  for (const input of [undefined, 'http://shop.example', 'https://shop.example/path',
    'https://a:b@shop.example', 'https://shop.example/?x=1', 'https://shop.example/#x']) {
    assert.throws(() => checkoutOrigin(input, true))
  }
})
