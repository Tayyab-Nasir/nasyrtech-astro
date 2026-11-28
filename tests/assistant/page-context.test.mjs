import {test} from 'node:test';
import assert from 'node:assert/strict';
const {chatPageContext}=await import('../../src/assistant-page-context.ts');

test('browser sends only a valid-shaped service selector in page context',()=>{
  assert.equal(chatPageContext('/pricing/','?service=website-design&utm_email=person%40example.test&token=secret'),'/pricing/?service=website-design');
  assert.equal(chatPageContext('/pricing/','?service=website-design&service=logo-design'),'/pricing/');
  assert.equal(chatPageContext('/pricing/','?service=person%40example.test'),'/pricing/');
  assert.equal(chatPageContext('/about/','?utm_campaign=example'),'/about/');
});
