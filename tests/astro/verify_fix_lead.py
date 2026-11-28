"""Independently reopen this review's disposable SQLite after workerd stops. No network."""
import json, sqlite3, sys
from pathlib import Path
from uuid import UUID
from review_browser_support import ROOT

TABLES=('assistant_leads','assistant_bookings','assistant_notifications')

def inspect(state, email, key=None):
    state=Path(state).resolve(strict=True)
    assert state.is_relative_to((ROOT/'.astro-local').resolve()) and state.name=='d1'
    files=[]
    for path in sorted(state.rglob('*.sqlite')):
        with sqlite3.connect(path.as_uri()+'?mode=ro',uri=True,timeout=5) as db:
            if db.execute("select 1 from sqlite_master where type='table' and name='assistant_leads'").fetchone():files.append(path)
    assert len(files)==1,files
    with sqlite3.connect(files[0].as_uri()+'?mode=ro',uri=True,timeout=5) as db:
        db.row_factory=sqlite3.Row
        counts={t:db.execute('select count(*) from '+t).fetchone()[0] for t in TABLES}
        # Exclude sessions, tokens, personal data and unrelated records. The
        # synthetic row is looked up with the actual browser-generated UUID.
        rows=[] if key is None else [dict(r) for r in db.execute('select id,idempotency_key,offering,plan,brief,consent_version,calendar_consent,email_consent from assistant_leads where email=? and idempotency_key=?',(email,key))]
        return {'sqlite':str(files[0].relative_to(ROOT)),'counts':counts,'rows':rows}

def verify(directory):
    directory=Path(directory).resolve(strict=True);assert directory.is_relative_to((ROOT/'.astro-evidence').resolve())
    proof=json.loads((directory/'browser.json').read_bytes());key=proof['submissionId'];assert UUID(key).version==4
    assert proof['email'].endswith('@example.invalid') and proof['status']==201 and proof['attempts']==1
    assert proof['capabilities']=={'leadCapture':True,'aiAvailable':False,'calendarConnected':False,'emailConnected':False}
    before=proof['beforeExactPost'];assert before['rows']==[] and all(n==0 for n in before['counts'].values())
    now=inspect(proof['state'],proof['email'],key);assert now['counts']==dict(zip(TABLES,[1,0,0])) and len(now['rows'])==1
    row=now['rows'][0];assert proof['receipt']=='NT-'+row['id'] and row['idempotency_key']==key
    assert row['offering']=='website-design' and row['plan']=='Complete' and row['consent_version'] and row['calendar_consent']==row['email_consent']==0
    assert {'Project market: Toronto, Canada','Services: Websites & e-commerce'}<=set(row['brief'].splitlines())
    result={'ok':True,'buildId':proof['buildId'],'sourceRevision':proof['sourceRevision'],'receipt':proof['receipt'],'submissionId':key,'status':proof['status'],'before':0,'after':1,'ownedCounts':now['counts'],'offering':row['offering'],'plan':row['plan'],'city':'Toronto, Canada','sqlite':now['sqlite'],'mode':'ro'}
    print(json.dumps(result,indent=2));return result

if __name__=='__main__':verify(sys.argv[1])
