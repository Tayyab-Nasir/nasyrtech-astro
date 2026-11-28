import {JSDOM} from 'jsdom';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {uiPrelude} from '../../scripts/astro/ui-prelude.mjs';
const prelude=await uiPrelude('privacy-start');
// React's real SSR puts a separate text delimiter between the literal space and
// the preference sentence. A button alone is not proof the screen reader's live status is right.
const original='<section id="analytics"><div class="counts-settings"><p role="status"><strong>Usage counts</strong> <!-- -->Checking your preference.</p><div class="counts-actions"><button disabled aria-pressed="false">Turn counts on</button><button disabled aria-pressed="false">Turn counts off</button></div><noscript>Optional analytics stay off while JavaScript is unavailable.</noscript></div></section>';
function fixture(option={}){
 const dom=new JSDOM(original,{url:'https://example.invalid/privacy-policy/',runScripts:'outside-only'}),w=dom.window;
 if(option.signal)Object.defineProperty(w.navigator,'globalPrivacyControl',{value:true});
 if(option.saved)w.localStorage.setItem('nasyrtech-optional-counts',option.saved);
 if(option.legacy)w.sessionStorage.setItem('nasyrtech-optional-counts','off');
 if(option.deny)w.Storage.prototype.getItem=()=>{throw Error('not available')};
 if(option.readonly)w.Storage.prototype.setItem=()=>{throw Error('quota')};
 w.eval(prelude);w.eval(prelude);
 return {w,dom,el:w.document.querySelector('#analytics'),label:()=>w.document.querySelector('[role=status]').textContent,close:()=>w.close()};
}
test('saved preference replaces all SSR status text before any chat code; changes once and leaves focus',()=>{
 const f=fixture({saved:'off'});try{ const [on,off]=f.el.querySelectorAll('button');assert.equal(f.label(),'Usage counts Off for this browser.');let n=0;f.w.addEventListener('nt:optional-counts-change',()=>n++);on.focus();on.click();assert.equal(f.label(),'Usage counts On for this browser.');assert.equal(f.w.localStorage.getItem('nasyrtech-optional-counts'),'on');assert.equal(on.getAttribute('aria-pressed'),'true');assert.equal(off.getAttribute('aria-pressed'),'false');assert.equal(f.w.document.activeElement,on);assert.equal(n,1);}finally{f.close();}
});
for(const [name,option,expected,noButtons] of [['legacy',{legacy:true},'Off for this browser.',false],['signal',{signal:true,saved:'on'},'Off because your browser sends a privacy signal.',true],['unavailable',{deny:true},'Off because your browser prevents us from saving an analytics preference.',true],['new',{},'On for this browser.',false]])test(name+' privacy state is exact without chat/React',()=>{const f=fixture(option);try{assert.equal(f.label(),'Usage counts '+expected);assert.equal(f.el.querySelectorAll('button').length,noButtons?0:2);}finally{f.close()}});
test('failed opt-out does not start allowing counts on a pageshow in the same document',()=>{const f=fixture({saved:'on',readonly:true});try{f.el.querySelector('button:last-child').click();const off='Usage counts Off because your browser prevents us from saving an analytics preference.';assert.equal(f.label(),off);f.w.dispatchEvent(new f.w.Event('pageshow'));assert.equal(f.label(),off);assert.equal(f.el.querySelectorAll('button').length,0);}finally{f.close()}});
