import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cents, digits } from '../src/lib/typed.ts';

test('amounts are read as people write them', () => {
  for (const [typed, want] of [['1,234', 123400], ['1,234.50', 123450], ['1 234,50 $', 123450], ['12,5', 1250], ['12.05', 1205], ['$40', 4000], ['١٢٫٥٠', 1250], ['1,234,567', 123456700],
    ['1.234', null], ['1,2345', null], ['12.345', null], ['', null], ['-5', null], ['abc', null]]) assert.equal(cents(typed), want, typed);
  assert.equal(digits('٥١٤ ٥٥٥-۰۱۲۳'), '5145550123');
});
