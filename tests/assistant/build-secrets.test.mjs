import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verifyReleaseSecrets } from '../../scripts/verify-release-secrets.mjs';

test('release verification rejects local environment files without exposing their contents',()=>{
  const root=mkdtempSync(join(tmpdir(),'nasyrtech-release-test-'));
  const server=join(root,'server'),client=join(root,'client');
  mkdirSync(server);mkdirSync(client);
  const workerEnv=join(server,'.dev.vars'),clientEnv=join(client,'.env.production');
  const clientScript=join(client,'app.js');
  try {
    assert.doesNotThrow(()=>verifyReleaseSecrets(root));
    writeFileSync(workerEnv,'synthetic-fixture-only');
    assert.throws(()=>verifyReleaseSecrets(root),error=>error.message.includes('.dev.vars')&&!error.message.includes('synthetic-fixture-only'));
    unlinkSync(workerEnv);writeFileSync(clientEnv,'synthetic-fixture-only');
    assert.throws(()=>verifyReleaseSecrets(root),error=>error.message.includes('.env.production')&&!error.message.includes('synthetic-fixture-only'));
    unlinkSync(clientEnv);assert.doesNotThrow(()=>verifyReleaseSecrets(root));
    const fixture=['sk','or','v1','0'.repeat(64)].join('-');
    writeFileSync(clientScript,`const accidental = '${fixture}';`);
    assert.throws(()=>verifyReleaseSecrets(root),error=>error.message.includes('app.js')&&!error.message.includes(fixture));
    const groqFixture=['gsk','0'.repeat(50)].join('_');
    writeFileSync(clientScript,`const accidental = '${groqFixture}';`);
    assert.throws(()=>verifyReleaseSecrets(root),error=>error.message.includes('app.js')&&!error.message.includes(groqFixture));
    unlinkSync(clientScript);assert.doesNotThrow(()=>verifyReleaseSecrets(root));
  } finally {
    for(const file of [workerEnv,clientEnv,clientScript])try{unlinkSync(file);}catch(error){if(error.code!=='ENOENT')throw error;}
    rmdirSync(server);rmdirSync(client);rmdirSync(root);
  }
});
