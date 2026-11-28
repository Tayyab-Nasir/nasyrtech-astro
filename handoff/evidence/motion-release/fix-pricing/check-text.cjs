// Offline shell fixture, not a release build. Run from the motion-integration worktree.
const {readFileSync}=require('node:fs');
const {createHash}=require('node:crypto');
const {createRequire}=require('node:module');
const {resolve}=require('node:path');
const {compileFunction}=require('node:vm');
const assert=require('node:assert/strict');
const r=createRequire(resolve('package.json'));
const {JSDOM}=r('jsdom');
const {transform:compile}=r('@astrojs/compiler');
const {transform,build}=r('esbuild');
const {experimental_AstroContainer:Container}=r('astro/container');
const sha=s=>createHash('sha256').update(s).digest('hex');
const load=code=>{const m={exports:{}};compileFunction(code,['module','exports','require'])(m,m.exports,r);return m.exports;};
const read=p=>readFileSync(p,'utf8');
function projection(raw){const doc=new JSDOM(raw).window.document;for(const n of doc.body.querySelectorAll('script,style,noscript,template'))n.remove();const text=doc.body.textContent.replace(/[\t\r\n\f ]+/g,' ').trim();return {sha256:sha(JSON.stringify(text)),left:text.includes('worldwide.Find'),right:text.includes('begins.Have')};}
(async()=>{
 const base='../evidence/motion-release';
 const expected=JSON.parse(read(base+'/publication/runs/final-20261128T083204695455Z/semantic-diff.json')).differences['/pricing/'].normalized_verbatim_body_text;
 const qa=JSON.parse(read(base+'/visitor-qa/runs/scratch-visitor-cc697aeb/result.json'));
 const old=read('.astro-local/c4890da3-071b-4cbc-925c-f8b9d0f41017/package/client/pricing/index.html');
 assert.equal(sha(old),qa.cases.find(c=>c.case==='pricing').documents[0].sha256);
 const source=read('src/pages/[...path].astro');
 const wrapper=source.match(/<div data-pricing-entry\b[\s\S]*?<\/div>/)[0].replace(/<PricingIsland\s+client:pricing=[\s\S]*?\/>/,'<Fragment set:html={Astro.props.widget} />');
 const c=await compile(wrapper,{filename:'pricing-wrapper.astro',compressHTML:true,resolvePath:x=>x});
 const component=load((await transform(c.code,{loader:'ts',format:'cjs'})).code).default;
 const app=await build({stdin:{contents:`export {default as Pricing} from './src/astro/PricingIsland';`,resolveDir:process.cwd()},platform:'node',format:'cjs',jsx:'automatic',mainFields:['module','main'],external:['react','react-dom'],bundle:true,write:false});
 const content=r('react-dom/server').renderToString(r('react').createElement(load(app.outputFiles[0].text).Pricing));
 const freshWrapper=await (await Container.create()).renderToString(component,{props:{widget:`<astro-island>${content}</astro-island>`}});
 const re=/<div data-pricing-entry\b[\s\S]*?<\/astro-island>\s*<\/div>/;
 assert.match(old,re);const fixture=old.replace(re,()=>freshWrapper);
 const before=projection(old),after=projection(fixture);assert.equal(before.sha256,expected.candidate);assert.equal(after.sha256,expected.original);assert.ok(after.left&&after.right);
 console.log(JSON.stringify({scope:'prior packaged shell with newly compiled wrapper and newly rendered pricing section; not a new package',priorPackageDocument:sha(old),sealedReferenceDigest:expected.original,before,after},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
