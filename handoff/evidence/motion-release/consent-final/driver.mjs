// Local workerd test driver. Database and the unchanged packaged service are the only application bindings.
export default {async test(_, env) {
  const x=JSON.parse(env.INPUT), sql=JSON.parse(env.SQL), tables=['assistant_bookings','assistant_lead_reviews','assistant_leads','assistant_limits','assistant_notifications','assistant_sessions'];
  const snap=async()=>{const d={};for(const t of tables)d[t]=(await env.DB.prepare('SELECT COUNT(*) AS n FROM '+t).first()).n;d.counts=(await env.DB.prepare('SELECT day,page,event,channel,total FROM site_daily_counts ORDER BY day,page,event,channel').all()).results;return d};
  if(x.mode==='init'){for(const q of sql)await env.DB.prepare(q).run();console.log('NT_RESULT '+JSON.stringify({runId:x.runId,mode:x.mode,after:await snap()}));return}
  if(x.mode!=='post'||sql.length||x.url!=='https://consent-contrast.invalid/api/site-count'||x.method!=='POST'||x.headers.origin!=='https://consent-contrast.invalid'||x.headers['sec-fetch-site']!=='same-origin'||x.headers['content-type']!=='application/json')throw Error('out of contract');
  const before=await snap();if(tables.some(k=>before[k]!==0)||before.counts.length)throw Error('not the initialized empty D1');
  const response=await env.APP.fetch(new Request(x.url,{method:x.method,headers:x.headers,body:x.body})),body=await response.text();console.log('NT_RESULT '+JSON.stringify({runId:x.runId,mode:x.mode,before,after:await snap(),status:response.status,headers:Object.fromEntries(response.headers),body}));
}};
