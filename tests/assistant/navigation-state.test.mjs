import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeFragment} from '../../src/navigation-state.ts';
test('deep-link fragments tolerate malformed escapes without aborting the app',()=>{
  assert.equal(decodeFragment('#contact'),'contact');
  assert.equal(decodeFragment('#service%20plans'),'service plans');
  assert.equal(decodeFragment('#%'),'%');
  assert.equal(decodeFragment('#%E0%A4%A'),'%E0%A4%A');
  assert.equal(decodeFragment(''),'');
});
