import {test} from 'node:test';
import assert from 'node:assert/strict';

const {googleCalendarScheduling}=await import('../../server/google-calendar-integration.ts');
const policy={timeZone:'UTC',windows:[{day:1,startMinute:540,endMinute:1020}],durationMinutes:30,intervalMinutes:30,minimumNoticeMinutes:60,maximumAdvanceDays:14};
const setting={calendarId:'studio@example.test',ownerEmail:'owner@example.test',policy};
const env={ASSISTANT_CALENDAR_ENABLED:'true',ASSISTANT_GOOGLE_CLIENT_ID:'client-id.apps.googleusercontent.com',ASSISTANT_GOOGLE_CLIENT_SECRET:'synthetic-client-secret',ASSISTANT_GOOGLE_REFRESH_TOKEN:'synthetic-refresh-token',ASSISTANT_GOOGLE_CALENDARS:JSON.stringify({developer:setting})};
const range={start:Date.parse('2026-11-02T14:00:00Z'),end:Date.parse('2026-11-02T14:30:00Z')};
const booking={requestId:'9b1addd4-1c4d-4033-afbd-222222222222',...range,visitorEmail:'visitor@example.test',ownerEmail:'owner@example.test'};

test('calendar connection requires explicit enablement and complete validated settings',()=>{
  let calls=0;const fetcher=async()=>{calls++;throw new Error('must not call');};
  const cases=[
    {},{...env,ASSISTANT_CALENDAR_ENABLED:'false'},{...env,ASSISTANT_GOOGLE_CLIENT_SECRET:''},
    {...env,ASSISTANT_GOOGLE_REFRESH_TOKEN:'bad\nvalue'},{...env,ASSISTANT_GOOGLE_CALENDARS:'{'},
    {...env,ASSISTANT_GOOGLE_CALENDARS:'{}'},
    {...env,ASSISTANT_GOOGLE_CALENDARS:JSON.stringify({developer:{...setting,calendarId:'primary'}})},
    {...env,ASSISTANT_GOOGLE_CALENDARS:JSON.stringify({developer:{...setting,ownerEmail:'bad@example.test\r\nX: y'}})},
    {...env,ASSISTANT_GOOGLE_CALENDARS:JSON.stringify({developer:{...setting,policy:{...policy,timeZone:'invalid/zone'}}})},
    {...env,ASSISTANT_GOOGLE_CALENDARS:JSON.stringify({other:setting})},
  ];
  for(const input of cases)assert.equal(googleCalendarScheduling(input,fetcher),undefined);
  assert.ok(googleCalendarScheduling(env,fetcher));assert.equal(calls,0);
});

test('owner OAuth grant connects configured calendar operations without exposing credentials',async()=>{
  let refreshes=0;let event;
  const fetcher=async(url,options)=>{
    assert.equal(options.redirect,'manual');
    if(url==='https://oauth2.googleapis.com/token'){
      refreshes++;assert.equal(options.method,'POST');
      const form=new URLSearchParams(options.body);
      assert.equal(form.get('grant_type'),'refresh_token');assert.equal(form.get('refresh_token'),'synthetic-refresh-token');
      return Response.json({access_token:'synthetic-access-token',token_type:'Bearer',expires_in:3600});
    }
    assert.equal(options.headers.Authorization,'Bearer synthetic-access-token');
    if(url==='https://www.googleapis.com/calendar/v3/freeBusy'){
      const request=JSON.parse(options.body);assert.deepEqual(request.items,[{id:setting.calendarId}]);
      return Response.json({timeMin:request.timeMin,timeMax:request.timeMax,calendars:{[setting.calendarId]:{busy:[]}}});
    }
    if(options.method==='POST'){
      assert(url.endsWith('/events?conferenceDataVersion=1&sendUpdates=all'));
      event=JSON.parse(options.body);
    } else assert.equal(options.method,'GET');
    return Response.json({...event,status:'confirmed',conferenceData:{createRequest:{status:{statusCode:'success'}},entryPoints:[{entryPointType:'video',uri:'https://meet.google.com/abc-defg-hij'}]}});
  };
  const gateway=googleCalendarScheduling(env,fetcher).specialists.developer.gateway;
  assert.deepEqual(await gateway.busy(setting.calendarId,range),[]);
  const created=await gateway.insert(setting.calendarId,booking);
  assert.equal(created.kind,'created');assert.equal(created.conference,'ready');assert.equal(created.notifications,'requested');
  assert.deepEqual(event.attendees,[{email:booking.visitorEmail},{email:booking.ownerEmail}]);
  assert.equal((await gateway.reconcile(setting.calendarId,booking)).kind,'created');
  assert.equal(refreshes,1);
  await assert.rejects(gateway.busy('unconfigured@example.test',range),/unavailable/);
  assert.deepEqual(await gateway.insert('unconfigured@example.test',booking),{kind:'rejected'});
  assert.deepEqual(await gateway.reconcile('unconfigured@example.test',booking),{kind:'unknown'});
  assert.equal(refreshes,1);
  await googleCalendarScheduling(env,fetcher).specialists.developer.gateway.busy(setting.calendarId,range);
  assert.equal(refreshes,2); // No token or promise is shared across website requests.
});

test('failed or malformed token refresh never sends a calendar event or leaks details',async()=>{
  for(const tokenReply of [
    async()=>new Response('provider secret detail',{status:401}),
    async()=>new Response(null,{status:302,headers:{Location:'https://other.example.test/collect'}}),
    async()=>Response.json({access_token:'bad\ntoken',token_type:'Bearer',expires_in:3600}),
    async()=>Response.json({access_token:'synthetic-access-token',token_type:'Bearer',expires_in:0}),
    async()=>{throw new Error('provider secret detail');},
  ]){
    let calls=0;const gateway=googleCalendarScheduling(env,async(url)=>{calls++;assert.equal(url,'https://oauth2.googleapis.com/token');return tokenReply();}).specialists.developer.gateway;
    await assert.rejects(gateway.busy(setting.calendarId,range),error=>/unavailable/.test(error.message)&&!error.message.includes('secret'));
    assert.deepEqual(await gateway.insert(setting.calendarId,booking),{kind:'rejected'});
    assert.deepEqual(await gateway.reconcile(setting.calendarId,booking),{kind:'unknown'});
    assert.equal(calls,1);
  }
});

test('calendar redirects are not followed and cannot confirm a booking',async()=>{
  const calls=[];
  const fetcher=async(url,options)=>{
    calls.push(url);assert.equal(options.redirect,'manual');
    if(url==='https://oauth2.googleapis.com/token')return Response.json({access_token:'synthetic-access-token',token_type:'Bearer',expires_in:3600});
    return new Response(null,{status:302,headers:{Location:'https://other.example.test/collect'}});
  };
  const gateway=googleCalendarScheduling(env,fetcher).specialists.developer.gateway;
  await assert.rejects(gateway.busy(setting.calendarId,range),/unavailable/);
  assert.deepEqual(await gateway.insert(setting.calendarId,booking),{kind:'unknown'});
  assert.deepEqual(await gateway.reconcile(setting.calendarId,booking),{kind:'unknown'});
  assert.equal(calls.length,4);
  assert(calls.every(url=>!url.includes('other.example.test')));
});
