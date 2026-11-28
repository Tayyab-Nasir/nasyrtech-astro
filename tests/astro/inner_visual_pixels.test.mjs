import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import { installArt } from '../../src/astro/runtime/inner-art.ts';

const sheets=['brand-experience','visual-refresh','performance'].map(n=>readFileSync(new URL(`../../src/${n}.css`,import.meta.url),'utf8')).join('\n');
// No layout engine or package build. Hold both RAF turns to distinguish a
// real first-interaction failure from missing input, missing cells or remount.
function fixture(city) {
  const link = `<a class="pixel-target" href="/case-studies/example/?market=${city}"><div class="market-project-frame"><span class="pixel-effect is-compact"><span class="pixel-reveal"></span></span></div></a>`;
  const dom = new JSDOM(`<style>${sheets}</style><main><figure class="market-work">${link}</figure><aside>${link}</aside></main>`);
  const {document} = dom.window, frames = [], reads = [];
  Object.assign(globalThis, {document, requestAnimationFrame: cb => frames.push(cb), getComputedStyle: el => {
    const style=dom.window.getComputedStyle(el);
    reads.push({element:el, armed:el.closest('.pixel-effect')?.classList.contains('is-armed'), opacity:style.opacity});
    return style;
  }});
  const target = document.querySelector('figure a'), effect = target.querySelector('.pixel-effect');
  const snap = () => ({same:document.querySelector('figure a')===target && target.isConnected,
    cells:target.querySelectorAll('.pixel-reveal i').length, armed:effect.classList.contains('is-armed')});
  return {dom, document, target, effect, reads, snap, install:()=>installArt(document.querySelector('main')),
    frame:()=>frames.splice(0).forEach(fn=>fn(16)), hover:()=>target.dispatchEvent(new dom.window.Event('pointerenter'))};
}
for (const [city,gesture] of [['vancouver','hover'],['vancouver','focus'],['toronto','focus']]) {
  test(`${city}: first ${gesture} arms the same 96-cell grid without waiting for paint callbacks`, () => {
    const f=fixture(city); f.install();
    assert.deepEqual(f.snap(),{same:true,cells:0,armed:false});
    if(gesture==='hover') f.hover(); else f.target.focus();
    const first=f.snap(); f.frame(); const next=f.snap(); f.frame(); const settled=f.snap();
    console.log(`${city}/${gesture}:`, JSON.stringify([first,next,settled]));
    assert.deepEqual(first,{same:true,cells:96,armed:true});
    assert.ok(f.reads.some(r=>r.element.matches('.pixel-reveal i') && !r.armed && r.opacity==='0'),'resolve the authored hidden style before opening the gate');
    const cells=[...f.target.querySelectorAll('.pixel-reveal i')];
    for (const i of [0,17,95]) {
      const row=Math.floor(i/12), col=i%12;
      assert.equal(cells[i].style.getPropertyValue('--pixel-in'),`${(row+col)*.018}s`);
      assert.equal(cells[i].style.getPropertyValue('--pixel-out'),`${((8-row)+(12-col))*.012}s`);
    }
    f.target.focus(); f.hover(); assert.deepEqual([...f.target.querySelectorAll('i')],cells);
    const active=f.dom.window.getComputedStyle(cells[0]);
    assert.equal(active.opacity,'1'); assert.match(active.transition,/opacity \.25s/);
    f.target.blur(); assert.ok(!f.target.matches(':focus-visible'));
    // jsdom caches descendant computed styles across a parent focus change.
    // Invalidate its style cache without changing any selector in the real CSS.
    cells[0].setAttribute('data-test-style-read','');
    assert.equal(f.dom.window.getComputedStyle(cells[0]).opacity,'0');
    assert.equal(f.target.getAttribute('href'),`/case-studies/example/?market=${city}`);
    assert.equal(f.document.querySelector('aside .pixel-reveal').childElementCount,0);
    f.dom.window.close();
  });
}
test('a focus that precedes the optional art module is adopted without a second gesture',()=>{
  const f=fixture('vancouver'); f.target.focus(); f.install();
  assert.deepEqual(f.snap(),{same:true,cells:96,armed:true}); f.dom.window.close();
});
test('a populated but unarmed market grid is not mistaken for completed animation',()=>{
  const f=fixture('vancouver'), pix=f.effect.querySelector('.pixel-reveal');
  for(let i=0;i<96;i++)pix.append(f.document.createElement('i'));
  const before=[...pix.children]; f.install(); f.hover(); f.frame(); f.frame();
  assert.deepEqual(f.snap(),{same:true,cells:96,armed:true}); assert.deepEqual([...pix.children],before); f.dom.window.close();
});
test('non-market case-index pixels keep their two-frame preparation and native focus',()=>{
  const f=fixture('unused'); f.target.parentElement.className=''; f.target.classList.add('case-index-row'); f.install();
  f.target.focus(); const cells=[...f.target.querySelectorAll('i')];assert.equal(cells.length,96);
  assert.ok(!f.effect.classList.contains('is-armed')); f.frame();assert.ok(!f.effect.classList.contains('is-armed'));
  f.frame();assert.ok(f.effect.classList.contains('is-armed'));assert.equal(f.document.activeElement,f.target);
  assert.equal(f.dom.window.getComputedStyle(cells[0]).opacity,'1');f.dom.window.close();
});
