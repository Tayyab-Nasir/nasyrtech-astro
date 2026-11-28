// Cold Lighthouse navigations against the two optimized local Worker builds.
// Install Lighthouse separately from the website's runtime dependencies.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const requireLab = createRequire(resolve(process.env.LIGHTHOUSE_DIR || 'node_modules/lighthouse', 'package.json'));
const lighthouse = (await import(pathToFileURL(requireLab.resolve('lighthouse')).href)).default;
const {launch} = await import(pathToFileURL(requireLab.resolve('chrome-launcher')).href);
const routes = {home:'/', service:'/services/workflow-automation/', pricing:'/pricing/', contact:'/contact/',
  case:'/case-studies/cdrc/', regional:'/service-areas/toronto/'};
const origins = {original:'http://127.0.0.1:4873', astro:'http://127.0.0.1:4871'};
const output = resolve(process.argv[2] || '.astro-evidence/benchmark.json');
const hashes = {};
for (const [role, origin] of Object.entries(origins)) {
  const r = await fetch(origin);
  assert.equal(r.status, 200);
  hashes[role] = createHash('sha256').update(await r.text()).digest('hex');
  const config = await (await fetch(origin + '/api/assistant/config')).json();
  assert(config.leadCapture && !config.calendarConnected && !config.emailConnected && !config.aiAvailable);
}
const report = {homeSHA256:hashes, routes, runs:[]};
try {
  const saved = JSON.parse(await readFile(output,'utf8'));
  assert.deepEqual(saved.homeSHA256, hashes, 'The measured build changed');
  Object.assign(report, saved);
} catch (error) { if (error.code !== 'ENOENT') throw error; }
await mkdir(dirname(output), {recursive:true});
const auditIds = ['largest-contentful-paint','cumulative-layout-shift','total-blocking-time','network-requests'];
for (let round=1; round<=5; round++) {
  for (const [route,path] of Object.entries(routes)) {
    const roles = round % 2 ? ['original','astro'] : ['astro','original'];
    for (const role of roles) {
      if (report.runs.some(r => r.round === round && r.route === route && r.role === role)) continue;
      const chrome = await launch({chromePath:process.env.CHROME_PATH, logLevel:'silent', chromeFlags:[
        '--headless=new','--no-first-run','--disable-background-networking','--disable-sync','--no-proxy-server',
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost','--enable-unsafe-swiftshader',
      ]});
      try {
        const url = origins[role] + path;
        const {lhr} = await lighthouse(url, {port:chrome.port, logLevel:'error', output:'json',
          onlyAudits:auditIds, formFactor:'mobile', throttlingMethod:'simulate', maxWaitForLoad:45000});
        assert(!lhr.runtimeError, JSON.stringify(lhr.runtimeError));
        const audits = lhr.audits;
        const entries = audits['network-requests'].details.items;
        const scripts = entries.filter(r => r.resourceType === 'Script' && r.statusCode === 200);
        const doc = entries.find(r => r.resourceType === 'Document' && r.url === url);
        assert(doc?.statusCode === 200 && scripts.length && scripts.every(r => r.url.startsWith(origins[role] + '/')));
        const metrics = Object.fromEntries(auditIds.slice(0,3).map((id,i) =>
          [['lcpMs','cls','tbtMs'][i], audits[id].numericValue]));
        assert(Object.values(metrics).every(Number.isFinite), JSON.stringify(metrics));
        report.lighthouseVersion = lhr.lighthouseVersion;
        report.browser = lhr.environment.hostUserAgent;
        report.throttling = lhr.configSettings.throttling;
        report.viewport = lhr.configSettings.screenEmulation;
        const row = {round,role,route,jsBytes:scripts.reduce((n,r)=>n+r.transferSize,0),
          htmlBytes:doc.transferSize, scriptCount:scripts.length,...metrics, warnings:lhr.runWarnings};
        report.runs.push(row);
        await writeFile(output, JSON.stringify(report,null,2)+'\n');
        console.log(round,role,route,row.jsBytes, Math.round(row.lcpMs), row.cls.toFixed(4), Math.round(row.tbtMs));
      } finally { await chrome.kill(); }
    }
  }
}
