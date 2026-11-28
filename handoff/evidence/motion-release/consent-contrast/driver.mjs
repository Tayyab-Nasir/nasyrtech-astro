// workerd test: no listener, external service, persistent storage, or application imports changed.
export default {async test(ctrl, env) {
  const {DB,APP}=env, x=JSON.parse(env.INPUT), sql=JSON.parse(env.SQL);
  for(const statement of sql) await DB.prepare(statement).run();
  async function snapshot(){const result={}; for(const table of ['assistant_leads','assistant_bookings','assistant_notifications']) result[table]=(await DB.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first()).n; result.counts=(await DB.prepare('SELECT day,page,event,channel,total FROM site_daily_counts ORDER BY day,page,event,channel').all()).results; return result;}
  const before=await snapshot(); if(before.counts.length||before.assistant_leads||before.assistant_bookings||before.assistant_notifications)throw Error('not a fresh D1');
  const req=new Request(x.url,{method:x.method,headers:x.headers,...(x.body===null?{}:{body:x.body})});
  const response=await APP.fetch(req), body=await response.text(),after=await snapshot();
  console.log('NT_RESULT '+JSON.stringify({before,after,status:response.status,headers:Object.fromEntries(response.headers),body}));
}};
