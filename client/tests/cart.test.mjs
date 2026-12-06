import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { addSelectionError, selectionStock } from '../src/lib/stock.ts'

const storage = new Map()
globalThis.localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: (key) => storage.delete(key),
}
const { useCartStore } = await import('../src/store/cartStore.ts')
const product = { id: 'shirt', variants: [
  { size: 'M', colorName: 'Ivory', stock: 2 },
  { size: 'L', colorName: 'Ivory', stock: 0 },
  { size: 'S', colorName: 'Ivory', stock: 20 },
] }
const cart = () => useCartStore.getState()
beforeEach(() => useCartStore.setState({ items: [], catalog: [], catalogSource: null, catalogError: null }))

test('loading and failed stock refresh prevent additions with clear reasons', () => {
  assert.match(cart().getAddError('shirt','M','Ivory'), /still loading/)
  assert.equal(cart().addItem('shirt','M','Ivory'), false)
  cart().setCatalog([product])
  assert.equal(cart().addItem('shirt','M','Ivory'), true)
  useCartStore.setState({ catalogError: 'offline' })
  assert.match(cart().getAddError('shirt','M','Ivory'), /could not be refreshed/)
  assert.equal(cart().addItem('shirt','M','Ivory'), false)
  assert.equal(cart().setQuantity(cart().items[0].id, 2), false)
  cart().setCatalog([product])
  assert.equal(cart().addItem('shirt','M','Ivory'), true)
})

test('stock limits include units already in the bag', () => {
  cart().setCatalog([product])
  assert.equal(cart().addItem('shirt','M','Ivory'), true)
  assert.match(cart().getAddError('shirt','M','Ivory',2), /Only 2 available; 1 already.*add 1 more/)
  assert.equal(cart().addItem('shirt','M','Ivory',2), false)
  assert.equal(cart().addItem('shirt','M','Ivory'), true)
  assert.equal(cart().items[0].quantity, 2)
  assert.match(cart().getAddError('shirt','M','Ivory'), /add 0 more/)
  assert.equal(cart().setQuantity(cart().items[0].id,3), false)
  assert.equal(cart().addItem('shirt','S','Ivory',20), true)
  assert.equal(cart().addItem('shirt','S','Ivory'), false)
})

test('sold-out, removed, missing, and invalid selections have distinct explanations', () => {
  cart().setCatalog([product])
  assert.match(cart().getAddError('shirt','','Ivory'), /choose a size and color/)
  assert.match(cart().getAddError('shirt','L','Ivory'), /sold out/)
  assert.match(cart().getAddError('shirt','M','Unknown'), /combination is not available/)
  assert.match(cart().getAddError('removed','M','Ivory'), /no longer available/)
  for (const quantity of [0,-1,1.5,NaN,Infinity]) {
    assert.equal(cart().addItem('shirt','M','Ivory',quantity), false)
    assert.match(cart().getAddError('shirt','M','Ivory',quantity), /whole-number/)
  }
})

test('a stock drop preserves and flags the old quantity, allowing reductions only', () => {
  cart().setCatalog([product])
  cart().addItem('shirt','S','Ivory',8)
  const id = cart().items[0].id
  const reduced = { id: 'shirt', variants: [{ size: 'S', colorName: 'Ivory', stock: 3 }] }
  cart().setCatalog([reduced])
  assert.equal(cart().items[0].quantity,8)
  assert.equal(selectionStock(reduced,'S','Ivory',8).exceedsStock,true)
  assert.match(cart().getAddError('shirt','S','Ivory'), /Reduce your bag quantity first/)
  assert.equal(cart().setQuantity(id,9),false)
  assert.equal(cart().setQuantity(id,7),true)
  assert.equal(cart().setQuantity(id,3),true)
  assert.equal(selectionStock(reduced,'S','Ivory',cart().items[0].quantity).exceedsStock,false)
  assert.equal(cart().setQuantity(id,4),false)
})

test('sold-out or removed bag selections can still be removed', () => {
  cart().setCatalog([product]); cart().addItem('shirt','M','Ivory')
  cart().setCatalog([])
  assert.equal(selectionStock(undefined,'M','Ivory',1).exceedsStock,true)
  cart().removeItem(cart().items[0].id)
  assert.equal(cart().items.length,0)
})

test('actual stock is reported separately from the per-selection bag limit', () => {
  const bulk = { id: 'bulk', variants: [{ size: 'M',colorName: 'Ivory',stock: 1500 }] }
  const state = selectionStock(bulk,'M','Ivory',998)
  assert.equal(state.stock,1500)
  assert.equal(state.remaining,1)
  assert.match(addSelectionError(bulk,'M','Ivory',998,2), /bag limit is 999/)
})

test('bag persistence keeps selected sizes, colors, and quantities', async () => {
  cart().setCatalog([product]); cart().addItem('shirt','M','Ivory',2)
  const saved = structuredClone(cart().items)
  await useCartStore.persist.rehydrate()
  assert.deepEqual(cart().items,saved)
})
