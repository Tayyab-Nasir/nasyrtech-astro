import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const panel = await readFile(new URL('../../src/AssistantPanel.tsx', import.meta.url), 'utf8');

test('assistant handoff is guarded before mutating request state during an in-flight operation', () => {
  const handoff = panel.slice(panel.indexOf('const handoff='), panel.indexOf('const canBook='));
  assert(handoff.includes('if(busy.current)return;'));
  assert(handoff.indexOf('if(busy.current)return;') < handoff.indexOf("setMode('form')"));
});

test('all assistant handoff entry buttons expose their pending disabled state', () => {
  const buttons = [...panel.matchAll(/<button\b[^>]*onClick=\{\(\)=>handoff\([^>]+>/g)];
  assert.equal(buttons.length, 3);
  for (const button of buttons) assert(button[0].includes('disabled={pending}'));
  assert(panel.includes('<button disabled={pending} onClick={()=>onChoose(item,plan.name)}>'));
  assert(panel.includes('<PackageCard key={item.slug} item={item} pending={pending}'));
});

test('assistant configuration requests have a bounded connection deadline', () => {
  const connect = panel.slice(panel.indexOf('async function connect()'), panel.indexOf('async function request('));
  assert(connect.includes('signal:AbortSignal.timeout(15000)'));
});

test('receipt mode has a focus destination rather than the removed form heading', () => {
  assert(panel.includes('const receiptTitle=useRef<HTMLHeadingElement>(null)'));
  assert(panel.includes("mode==='form'?formTitle.current?.focus():receiptTitle.current?.focus()"));
  assert(panel.includes('<h2 tabIndex={-1} ref={receiptTitle}>'));
});

test('request removal serializes with background booking checks and stops subsequent polling', () => {
  const remove = panel.slice(panel.indexOf('<button className="nt-delete"'), panel.indexOf('<Trash size={14}/>'));
  assert(remove.includes('if(busy.current||!receipt)return;busy.current=true;'));
  assert(remove.includes('finally{busy.current=false;if(mounted.current)setPending(false);}'));
  assert(panel.includes("if(deleted||mode!=='receipt'"));
  assert(panel.includes('},[deleted,mode,receipt?.reference'));
});

test('starting a new chat does not discard an unresolved booking duplicate guard', () => {
  const reset = panel.slice(panel.indexOf('if(!pending){setWasResumed(false);setMessages([])'), panel.indexOf('aria-label="New conversation"'));
  assert(reset.length > 0);
  assert(!reset.includes('clearPendingBooking('));
  assert(panel.includes('if(prior){setPriorBooking(prior);'));
});
