import test from 'node:test';
import assert from 'node:assert/strict';
import {submitContactRequest} from '../../src/contact-request.ts';

const lead={firstName:'Alex',lastName:'Morgan',email:'visitor@example.test',phone:'+12025550100',company:'',website:'',offering:'website-design',plan:'Focused',specialist:'consultant',brief:'Services: Websites\n\nA website redesign.',timezone:'UTC',preferredTime:'',consent:true,calendarConsent:false,emailConsent:true,idempotencyKey:'12345678-1234-4123-8123-123456789abc',websiteTrap:'',preferredInstant:null};
const receipt={reference:'NT-12345678-1234-4123-8123-123456789abc',status:'received',message:'Your enquiry was saved.'};

test('contact enquiry uses the protected session and the supplied consent',async()=>{
  const requests=[];
  const fetcher=async(url,options)=>{
    requests.push({url,options});
    return url.endsWith('/config') ? Response.json({csrf:'csrf-test',leadCapture:true,emailConnected:true}) : Response.json(receipt,{status:201});
  };
  assert.deepEqual(await submitContactRequest(lead,fetcher),receipt);
  assert.deepEqual(requests.map(item=>item.url),['/api/assistant/config','/api/assistant/leads']);
  assert.equal(requests[1].options.credentials,'same-origin');
  assert.equal(requests[1].options.headers['X-Assistant-CSRF'],'csrf-test');
  const sent=JSON.parse(requests[1].options.body);
  assert.equal(sent.emailConsent,true);assert.equal(sent.idempotencyKey,lead.idempotencyKey);
  assert.equal(sent.offering,'website-design');assert.equal(sent.plan,'Focused');
});

test('contact enquiry cannot grant email consent when the sender is unavailable',async()=>{
  let sent;
  const fetcher=async(url,options)=>url.endsWith('/config')
    ? Response.json({csrf:'csrf-test',leadCapture:true,emailConnected:false})
    : (sent=JSON.parse(options.body),Response.json(receipt,{status:201}));
  await submitContactRequest(lead,fetcher);
  assert.equal(sent.emailConsent,false);
});

test('contact enquiry does not submit when intake is unavailable and does not accept a malformed receipt',async()=>{
  let calls=0;
  await assert.rejects(submitContactRequest(lead,async()=>{calls++;return Response.json({csrf:'csrf-test',leadCapture:false});}),/temporarily unavailable/);
  assert.equal(calls,1);
  await assert.rejects(submitContactRequest(lead,async(url)=>url.endsWith('/config')
    ? Response.json({csrf:'csrf-test',leadCapture:true,emailConnected:false})
    : Response.json({status:'received'}, {status:201})),/could not confirm/);
});

test('contact configuration propagates cancellation and rejects disabled or malformed intake', async()=>{
  const {loadContactConfig}=await import('../../src/contact-request.ts');
  const controller=new AbortController(); controller.abort();
  await assert.rejects(loadContactConfig(async(_url,{signal})=>{
    assert(signal.aborted); signal.throwIfAborted();
  },controller.signal));
  for(const config of [null,{}, {leadCapture:false,csrf:'token'}, {leadCapture:true,csrf:''}]) {
    await assert.rejects(loadContactConfig(async()=>Response.json(config)),/temporarily unavailable/);
  }
  await assert.rejects(loadContactConfig(async()=>new Response('',{status:503})),/could not connect/);
  const config=await loadContactConfig(async(_url,options)=>{
    assert(options.signal instanceof AbortSignal); assert(!options.signal.aborted);
    return Response.json({leadCapture:true,csrf:'token',emailConnected:false});
  });
  assert.equal(config.emailConnected,false);
});
