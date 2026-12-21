import test from 'node:test';
import assert from 'node:assert/strict';
import {buyerQuestions} from '../../src/buyer-questions.ts';
test('buyer answers are distinct and do not promise search or business outcomes',()=>{
  // Published service routes, not an outdated count (which also misses substitutions).
  assert.deepEqual(Object.keys(buyerQuestions).sort(), [
    '3d-explainer-videos','3d-product-animation','ai-chatbots','ai-voice-agents','content-strategy','custom-ai-solutions','ebay-store-design','ecommerce-product-pages',
    'go-to-market','landing-page-design',
    'shopify-development','walmart-store-design','website-design','whatsapp-automation','workflow-automation',
  ]);
  const expandedFaqCounts = {
    '3d-product-animation':4,
    'ebay-store-design':3,
    'ecommerce-product-pages':3,
    'shopify-development':3,
    'walmart-store-design':3,
    'workflow-automation':3,
    'website-design':3,
    'whatsapp-automation':3,
  };
  const titles=[];
  for(const [service,items] of Object.entries(buyerQuestions)) {
    assert.equal(items.length,expandedFaqCounts[service] ?? 2);
    for(const item of items){assert(item.copy.length>150);titles.push(item.title);assert(!/guaranteed (rankings|leads|sales)|#1|100% accuracy/i.test(item.copy));}
  }
  assert.deepEqual(new Set(buyerQuestions['workflow-automation'].map(question=>question.title)),new Set([
    'Which workflow should a small team automate first?',
    'Does my workflow need AI, or would rules-based automation be enough?',
    'What happens when an integration fails or an automated action needs approval?',
  ]));
  assert.equal(new Set(titles).size,titles.length);
});
