import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeLensAddonPrice,
  computeShippingCost,
  evaluateCoupon,
  getStore,
} from '../server/store.js';
import {hashPassword, signSessionToken, verifyPassword, verifySessionToken} from '../server/security.js';

test('scrypt password hashing verifies matching password and rejects wrong password', () => {
  const hash = hashPassword('StrongOpticsPass123!');
  assert.ok(hash.startsWith('scrypt:'));
  assert.equal(verifyPassword('StrongOpticsPass123!', hash), true);
  assert.equal(verifyPassword('WrongPassword', hash), false);
});

test('HMAC session token signs and verifies user claims cleanly', () => {
  const token = signSessionToken({id: 42, email: 'test@focusopticsbd.com', role: 'CUSTOMER'});
  const verified = verifySessionToken(token);
  assert.ok(verified);
  assert.equal(verified?.userId, 42);
  assert.equal(verified?.role, 'CUSTOMER');
  assert.equal(verifySessionToken(`${token}tampered`), null);
});

test('lens configurator pricing sums vision type, brand, index, and coatings accurately', () => {
  const priced = computeLensAddonPrice({
    visionTypeSlug: 'single-vision', // 1200
    lensBrandSlug: 'zeiss', // 4500
    lensIndexCode: 'idx-167', // 3200
    optionCodes: ['coat-ar', 'coat-blue'], // 800 + 1400
  });
  assert.equal(priced.totalAddon, 1200 + 4500 + 3200 + 800 + 1400);
});

test('coupon evaluator enforces minimum order value and percentage caps', () => {
  const coupon = getStore().coupons.find((c) => c.code === 'FOCUS10');
  assert.ok(coupon);
  assert.equal(evaluateCoupon(coupon, 3000).valid, false);
  const applied = evaluateCoupon(coupon, 10000);
  assert.equal(applied.valid, true);
  assert.equal(applied.discount, 1000);
});

test('Bangladesh shipping calculation applies free inside Dhaka threshold', () => {
  const store = getStore();
  assert.equal(computeShippingCost('INSIDE_DHAKA', 10000, store.settings), store.settings.insideDhakaShipping);
  assert.equal(computeShippingCost('INSIDE_DHAKA', 20000, store.settings), 0);
  assert.equal(computeShippingCost('OUTSIDE_DHAKA', 20000, store.settings), store.settings.outsideDhakaShipping);
  assert.equal(computeShippingCost('STORE_PICKUP', 1000, store.settings), 0);
});
