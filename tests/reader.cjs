const assert = require('node:assert/strict');
const ts = require('typescript');
const listings = {};
new Function(
  'exports',
  ts.transpileModule(
    require('fs').readFileSync('src/lib/listings.ts', 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS } },
  ).outputText,
)(listings);
assert.equal(listings.priceLabel('rent', 5000), '5 000 so‘m/kun');
assert.equal(listings.priceLabel('sale', 80000), '80 000 so‘m');
assert.equal(listings.priceLabel('gift', 80000), '');
assert.equal(listings.listingType('__proto__'), undefined);
const mod = {};
new Function(
  'exports',
  'require',
  ts.transpileModule(require('fs').readFileSync('src/lib/reader.ts', 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText,
)(mod, () => listings);
assert.equal(mod.isbnCode('978-0-306-40615-7'), '9780306406157');
assert.equal(mod.isbnCode('0-8044-2957-X'), '080442957X');
assert.equal(mod.isbnCode('9780306406158'), '');
const u = {
  id: 'a',
  wishlistBooks: ['O‘tkan kunlar'],
  favoriteGenres: ['Roman'],
};
const mine = {
  id: '1',
  ownerId: 'a',
  title: 'Nomus',
  status: 'active',
  swapTerm: { type: 'permanent' },
};
const other = {
  ...mine,
  id: '2',
  ownerId: 'b',
  title: "O'tkan kunlar",
  category: 'Roman',
  ownerWishlist: ['nomus'],
};
assert.equal(mod.score(other, u), 4);
assert.equal(mod.matches([mine, other], u).length, 1);
for (const patch of [
  { ownerWishlist: [] },
  { status: 'swapped' },
  { ownerId: 'a' },
  { swapTerm: { type: 'gift' } },
])
  assert.deepEqual(mod.matches([mine, { ...other, ...patch }], u), []);
console.log('ISBN, matching, recommendations PASS');
