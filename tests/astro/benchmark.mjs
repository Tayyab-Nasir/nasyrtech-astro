// Cold Lighthouse navigations against the two optimized local Worker builds.
// Install Lighthouse separately from the website's runtime dependencies.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const requireLab = createRequire(resolve(process.env.LIGHTHOUSE_DIR || 'node_modules/lighthouse', 'package.json'));
const lighthouse = (await import(pathToFileURL(requireLab.resolve('lighthouse')).href)).default;
const {launch} = await import(pathToFileURL(requireLab.resolve('chrome-launcher')).href);
const {default:puppeteer} = await import(pathToFileURL(requireLab.resolve('puppeteer-core')).href);
const routes = {home:'/', service:'/services/workflow-automation/', pricing:'/pricing/', contact:'/contact/',
  case:'/case-studies/cdrc/', regional:'/service-areas/toronto/'};
const origins = Object.fromEntries(Object.entries({
  original:process.env.REFERENCE_PORT || '4873', astro:process.env.ASTRO_PORT || '4871',
}).map(([role,port]) => {
  assert(/^\d{4,5}$/.test(port) && Number(port)<65536);
  return [role,'http://127.0.0.1:'+port];
}));
const output = resolve(process.argv[2] || '.astro-evidence/benchmark.json');
const hashes = {};
for (const [role, origin] of Object.entries(origins)) {
  const r = await fetch(origin);
  assert.equal(r.status, 200);
  hashes[role] = createHash('sha256').update(await r.text()).digest('hex');
  const config = await (await fetch(origin + '/api/assistant/config')).json();
  assert(config.leadCapture && !config.calendarConnected && !config.emailConnected && !config.aiAvailable);
}
const protocol = 'mobile-foreground-devtools-4x-normal-motion-15s-v4';
const report = {protocol, homeSHA256:hashes, routes, runs:[], incompleteTraces:[]};
try {
  const saved = JSON.parse(await readFile(output,'utf8'));
  assert.deepEqual(saved.homeSHA256, hashes, 'The measured build changed');
  assert.equal(saved.protocol, protocol, 'The measurement protocol changed');
  Object.assign(report, saved);
} catch (error) { if (error.code !== 'ENOENT') throw error; }
await mkdir(dirname(output), {recursive:true});
const auditIds = ['largest-contentful-paint','cumulative-layout-shift','total-blocking-time','network-requests'];
async function persist() {
  await writeFile(output+'.tmp', JSON.stringify(report,null,2)+'\n');
  await rename(output+'.tmp', output);
}
class IncompleteTrace extends Error {}
async function measure(round,role,route,path) {
  const chrome = await launch({chromePath:process.env.CHROME_PATH, logLevel:'silent', chromeFlags:[
    '--headless=new','--no-first-run','--disable-background-networking','--disable-sync','--no-proxy-server',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost','--enable-unsafe-swiftshader',
  ]});
  try {
    const url = origins[role] + path;
    const browser = await puppeteer.connect({browserURL:'http://127.0.0.1:'+chrome.port});
    const [page] = await browser.pages();
    await page.bringToFront();
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}]);
    if(route==='home') await page.evaluateOnNewDocument(()=>{
      const observer=new MutationObserver(entries=>{
        for (const {target} of entries) {
          if (!(target instanceof Element && target.matches('.brand-intro .brand-object-control[data-ready="true"]'))) continue;
          const canvas=target.querySelector('.brand-object-canvas canvas');
          if (canvas?.width && canvas.height) {
            window.__depthPainted={atMs:Math.round(performance.now()),width:canvas.width,height:canvas.height};
            observer.disconnect(); break;
          }
        }
      });
      observer.observe(document,{subtree:true,attributes:true,attributeFilter:['data-ready']});
    });
    const {lhr} = await lighthouse(url, {port:chrome.port, logLevel:'error', output:'json',
      onlyAudits:auditIds, formFactor:'mobile', throttlingMethod:'devtools',
      pauseAfterLoadMs:15000, pauseAfterFcpMs:15000, maxWaitForLoad:60000}, undefined, page);
    assert(!lhr.runtimeError, JSON.stringify(lhr.runtimeError));
    const audits = lhr.audits;
    const entries = audits['network-requests'].details.items;
    const scripts = entries.filter(r => r.resourceType === 'Script' && r.statusCode === 200);
    const doc = entries.find(r => r.resourceType === 'Document' && r.url === url);
    assert(doc?.statusCode === 200 && scripts.length && scripts.every(r => r.url.startsWith(origins[role] + '/')));
    const visit = await page.evaluate(() => ({visible:document.visibilityState,
      motion:document.querySelector('[data-motion]')?.getAttribute('data-motion'),
      intro:sessionStorage.getItem('nasyrtech-intro-3d-seen'),depthReady:!!window.__depthPainted,
      firstScene:window.__depthPainted||null}));
    assert(visit.visible==='visible' && visit.motion==='on', JSON.stringify(visit));
    if (route === 'home') assert(visit.intro==='true' && scripts.some(r => r.url.includes('BrandDepthScene')) &&
      scripts.some(r => r.url.includes('three.module')), 'First-visit 3D capture incomplete: '+JSON.stringify(
        entries.filter(r=>/\.js(?:$|\?)/.test(r.url)).map(r=>[r.url.split('/').pop(),r.resourceType,r.statusCode,r.transferSize])));
    const metrics = Object.fromEntries(auditIds.slice(0,3).map((id,i) =>
      [['lcpMs','cls','tbtMs'][i], audits[id].numericValue]));
    if (!Object.values(metrics).every(Number.isFinite)) {
      const errors = Object.fromEntries(auditIds.slice(0,3).filter(id=>!Number.isFinite(audits[id].numericValue))
        .map(id=>[id,audits[id].errorMessage || audits[id].explanation || audits[id].scoreDisplayMode]));
      throw new IncompleteTrace(JSON.stringify({errors,metrics,warnings:lhr.runWarnings}));
    }
    report.lighthouseVersion = lhr.lighthouseVersion;
    report.browser = lhr.environment.hostUserAgent;
    report.throttling = lhr.configSettings.throttling;
    report.viewport = lhr.configSettings.screenEmulation;
    report.method = lhr.configSettings.throttlingMethod;
    report.afterLoadMs = lhr.configSettings.pauseAfterLoadMs;
    const row = {round,role,route,measuredAt:new Date().toISOString(),benchmarkIndex:lhr.environment.benchmarkIndex,
      jsBytes:scripts.reduce((n,r)=>n+r.transferSize,0),
      htmlBytes:doc.transferSize, scriptCount:scripts.length,visit,...metrics, warnings:lhr.runWarnings};
    row.documentAndJsBytes=row.htmlBytes+row.jsBytes;
    row.totalBytes=entries.reduce((n,r)=>n+(r.transferSize||0),0);
    report.runs.push(row);
    await persist();
    console.log(round,role,route,row.jsBytes, Math.round(row.lcpMs), row.cls.toFixed(4), Math.round(row.tbtMs),
      route==='home' ? '3D ready '+String(visit.depthReady) : '');
    await browser.disconnect();
  } finally { await chrome.kill(); }
}
for (let round=1; round<=5; round++) {
  for (const [route,path] of Object.entries(routes)) {
    const roles = round % 2 ? ['original','astro'] : ['astro','original'];
    for (const role of roles) {
      if (report.runs.some(r=>r.round===round && r.route===route && r.role===role)) continue;
      let attempts=0;
      while (true) {
        try { await measure(round,role,route,path); break; }
        catch (error) {
          if (!(error instanceof IncompleteTrace)) throw error;
          const details=JSON.parse(error.message);
          report.incompleteTraces.push({round,role,route,measuredAt:new Date().toISOString(),...details});
          await persist();
          console.warn('Incomplete Lighthouse trace',round,role,route,JSON.stringify(details));
          if (++attempts >= 3) throw error;
        }
      }
    }
  }
}
report.summary = {};
assert.equal(report.runs.length,60);
for (const route of Object.keys(routes)) {
  report.summary[route] = {};
  for (const role of Object.keys(origins)) {
    const rows = report.runs.filter(row => row.route===route && row.role===role);
    assert.deepEqual(rows.map(row=>row.round).sort(),[1,2,3,4,5]);
    report.summary[route][role] = Object.fromEntries(
      ['jsBytes','htmlBytes','documentAndJsBytes','totalBytes','lcpMs','cls','tbtMs'].map(key => {
        const sorted = rows.map(row=>row[key]).sort((a,b)=>a-b);
        return [key,{median:sorted[2],min:sorted[0],max:sorted[4]}];
      }));
  }
}
report.firstVisitScenes = Object.fromEntries(Object.keys(origins).map(role =>
  [role,report.runs.filter(row=>row.role===role && row.route==='home' && row.visit.depthReady).length]));
await writeFile(output+'.tmp',JSON.stringify(report,null,2)+'\n');
await rename(output+'.tmp',output);
console.log('Completed 60 cold mobile measurements.');
