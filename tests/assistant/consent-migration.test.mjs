import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';

test('existing enquiries do not acquire new calendar or email consent during migration',async()=>{
  const db=new DatabaseSync(':memory:');try{
    const dir=new URL('../../drizzle/',import.meta.url);
    const files=(await readdir(dir)).filter(name=>name.endsWith('.sql')).sort();
    for(const name of files.filter(name=>name<'0005_'))db.exec((await readFile(new URL(name,dir),'utf8')).replaceAll('--> statement-breakpoint',''));
    db.prepare(`INSERT INTO assistant_leads (id,session_hash,idempotency_key,first_name,last_name,email,phone,offering,specialist,brief,timezone,status,consent_version,created_at,expires_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run('old','session','old-key','A','B','a@example.test','+12025550100','website-design','developer','old request','UTC','received','2026-10-28',1,2);
    const next=files.find(name=>name.startsWith('0005_'));assert.ok(next);
    db.exec((await readFile(new URL(next,dir),'utf8')).replaceAll('--> statement-breakpoint',''));
    const row=db.prepare('SELECT calendar_consent,email_consent FROM assistant_leads').get();
    assert.equal(row.calendar_consent,0);assert.equal(row.email_consent,0);
  }finally{db.close();}
});

test('existing meeting notification rows remain meeting notifications after migration',async()=>{
  const db=new DatabaseSync(':memory:');try{
    const dir=new URL('../../drizzle/',import.meta.url);
    const files=(await readdir(dir)).filter(name=>name.endsWith('.sql')).sort();
    for(const name of files.filter(name=>name<'0006_'))db.exec((await readFile(new URL(name,dir),'utf8')).replaceAll('--> statement-breakpoint',''));
    db.prepare('INSERT INTO assistant_notifications (id,booking_id,recipient_role,state,created_at,updated_at) VALUES (?,?,?,?,?,?)').run('old-notice','old-booking','visitor','uncertain',1,1);
    const next=files.find(name=>name.startsWith('0006_'));assert.ok(next);
    db.exec((await readFile(new URL(next,dir),'utf8')).replaceAll('--> statement-breakpoint',''));
    const row=db.prepare('SELECT kind,state FROM assistant_notifications').get();
    assert.equal(row.kind,'meeting');assert.equal(row.state,'uncertain');
  }finally{db.close();}
});
