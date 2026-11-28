import test from 'node:test';
import assert from 'node:assert/strict';
import { assessWorkflow, duration, examples, setupRecovery, workflowDecision, worksheetNote } from '../../src/workflow-worksheet.ts';
import { workflowCampaignSource } from '../../shared/workflow-campaign.ts';
import worker from '../../worker/index.ts';

test('the worked example accounts for routine review, exceptions and initial setup', () => {
  const result = assessWorkflow(examples[0]);
  assert.equal(result.current, 150);
  assert.equal(result.future, 45);
  assert.equal(result.saved, 105);
  assert.equal(duration(result.saved), '1 h 45 min');
  assert.equal(setupRecovery(result.weeks), '2.3 weeks');
  assert.match(worksheetNote(examples), /Route an enquiry[\s\S]*1 h 45 min released/);
  assert.equal(workflowDecision(examples[1], 30), 'Measure first');
});
test('invalid, break-even and slower workflows produce distinct outcomes', () => {
  for (const change of [{ runs: '' }, {runs: '1.5'}, {percent:'101'}, {manual:'-1'}, {setup:'Infinity'}]) {
    assert.equal(assessWorkflow({ ...examples[0], ...change }), null);
  }
  const slower = assessWorkflow({...examples[0], manual:'1'});
  assert.equal(slower.saved, -20);
  assert.equal(slower.weeks, null);
  assert.equal(workflowDecision(examples[0], slower.saved), 'Keep manual');
  assert.equal(assessWorkflow({...examples[0], runs:'0'}).saved, 0);
  assert.equal(setupRecovery(assessWorkflow({...examples[0], setup:'0'}).weeks), 'No setup time');
});
test('worksheet campaigns use only recognized organic social tags', () => {
  const params = new URLSearchParams({utm_campaign:'first-workflow',utm_medium:'organic_social',utm_source:'linkedin'});
  assert.equal(workflowCampaignSource(params),'linkedin');
  for (const [field, value] of [['utm_source','invented'],['utm_medium','paid'],['utm_campaign','other']]) {
    const invalid = new URLSearchParams(params);
    invalid.set(field, value);
    assert.equal(workflowCampaignSource(invalid), undefined);
  }
});
test('the printed campaign URL carries its source to the existing worksheet for GET and HEAD', async () => {
  const env = {ASSETS: {fetch: async () => new Response(null, {status:404})}};
  for (const path of ['/first-workflow','/first-workflow/']) {
    for (const method of ['GET','HEAD']) {
      const r = await worker.fetch(new Request('https://test.invalid'+path+'?utm_source=reddit',{method}),env,{});
      assert.equal(r.status,308);
      assert.equal(r.headers.get('Location'),'/services/workflow-automation/?utm_source=reddit#time-savings');
    }
  }
  assert.equal((await worker.fetch(new Request('https://test.invalid/first-workflow',{method:'POST'}),env,{})).status,405);
  for (const [short,source] of [['ig','instagram'],['linkedin','linkedin'],['reddit','reddit'],['facebook','facebook']]) {
    const response=await worker.fetch(new Request('https://test.invalid/first-workflow/'+short+'?utm_source=untrusted&market=toronto'),env,{});
    const destination=new URL(response.headers.get('Location'),'https://test.invalid');
    assert.equal(response.status,308);
    assert.equal(workflowCampaignSource(destination.searchParams),source);
    assert.equal(destination.searchParams.get('market'),'toronto');
    assert.equal(destination.hash,'#time-savings');
  }
  assert.equal((await worker.fetch(new Request('https://test.invalid/first-workflow/unknown'),env,{})).status,404);
});

test('the printed game brief address opens the worked example and preserves the selected market', async () => {
  const env = {ASSETS: {fetch: async () => new Response(null, {status: 404})}};
  for (const path of ['/game-brief','/game-brief/']) {
    for (const method of ['GET','HEAD']) {
      const response = await worker.fetch(new Request('https://test.invalid'+path+'?market=toronto', {method}),env,{});
      assert.equal(response.status,308);
      assert.equal(response.headers.get('Location'),'/services/game-ui-ux/?market=toronto#game-interface-brief');
    }
  }
  const unsupported = await worker.fetch(new Request('https://test.invalid/game-brief', {method:'POST'}),env,{});
  assert.equal(unsupported.status,405);
  assert.equal(unsupported.headers.get('Allow'),'GET, HEAD');
});
