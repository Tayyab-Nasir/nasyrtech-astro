import assert from 'node:assert/strict';
import {parse} from 'parse5';
import postcss from 'postcss';

// Representative, first-paint layout from the approved case studies. A fourth
// column is the mobile value; the full CSS/visual review is a separate gate.
const layout = [
  ['.case-cover','max-width','1700px'], ['.inner-image-stage','overflow','hidden'],
  ['.inner-image-stage.is-site-capture','aspect-ratio','1265/712'],
  ['.inner-image-stage img','width','100%'], ['.inner-image-stage img','height','100%'],
  ['.inner-image-stage.is-site-capture img','object-fit','contain'],
  ['.inner-image-stage.is-site-capture img','transform','none!important'],
  ['.workflow-workspace','overflow','hidden'], ['.workflow-layout','display','grid'],
  ['.workflow-layout','grid-template-columns','1fr 1.7fr','1fr'],
  ['.workflow-steps','display','flex','grid'], ['.workflow-steps','flex-direction','column'],
  ['.workflow-steps','grid-template-columns',undefined,'1fr 1fr'],
  ['.workflow-stage','position','relative'], ['.workflow-stage','min-height','410px','400px'],
  ['.next-case-media','overflow','hidden'], ['.next-case-media>img.source-art','object-fit','contain'],
];
const wanted = new Set(layout.map(([s])=>s));
const tidy = s => s.trim().replace(/\s+/g,' ').replace(/\s*([>/])\s*/g,'$1');
const attrs = n => Object.fromEntries((n.attrs||[]).map(a=>[a.name,a.value]));
function* elements(n) { yield n; for(const child of n.childNodes||[]) yield* elements(child); }
function onScreen(media, width) {
  return media.toLowerCase().split(',').some(q=>{
    q=q.replace(/\s+/g,'');
    if(['','all','screen'].includes(q)) return true;
    const m=/^(?:(?:only)?screenand)?\((max|min)-width:(\d+)px\)$/.exec(q);
    return !!m && (m[1]==='max' ? width<=Number(m[2]) : width>=Number(m[2]));
  });
}

export async function checkInitialCaseCss(slug, html, readCss) {
  const cache=new Map();
  for(const scriptingEnabled of [true,false]) {
    const doc=parse(html,{scriptingEnabled});
    const root=doc.childNodes.find(n=>n.tagName==='html');
    const head=root.childNodes.find(n=>n.tagName==='head');
    const body=[...elements(root.childNodes.find(n=>n.tagName==='body'))];
    const has=(node,c)=>attrs(node).class?.split(/\s+/).includes(c);
    for(const cls of ['case-cover','workflow-workspace','workflow-layout','workflow-steps','workflow-stage','next-case-media'])
      assert(body.some(n=>has(n,cls)),`${slug}: missing initial .${cls} element`);
    assert(body.some(n=>n.tagName==='img' && has(n.parentNode,'inner-image-stage') && has(n.parentNode,'is-site-capture')),`${slug}: missing case capture`);
    assert(body.some(n=>n.tagName==='img' && has(n,'source-art') && has(n.parentNode,'next-case-media')),`${slug}: missing next-case preview artwork`);
    const links=head.childNodes.flatMap(n=>!scriptingEnabled && n.tagName==='noscript' ? n.childNodes : [n]);
    for(const width of [1440,761,760,390]) {
      const values=new Map();
      for(const link of links) {
        if(link.tagName!=='link') continue;
        const a=attrs(link), rel=(a.rel||'').toLowerCase().split(/\s+/);
        if(!rel.includes('stylesheet') || rel.includes('alternate') || 'disabled' in a || a.title ||
           Object.keys(a).some(k=>k.startsWith('on')) || (a.type && a.type.toLowerCase()!=='text/css') || !onScreen(a.media||'',width)) continue;
        // Packaged, root-relative CSS only. Never read remote, escaped or traversing URLs.
        if(!/^\/(?:[\w-]+\/)*[\w.-]+\.css(?:\?[^#]*)?$/.test(a.href||'')) continue;
        const path=a.href.split('?')[0];
        if(!cache.has(path)) cache.set(path,postcss.parse(await readCss(path),{from:undefined}));
        cache.get(path).walkRules(rule=>{
          // Ignore print, keyframes, supports, nested rules and other unproven contexts.
          for(let p=rule.parent;p.type!=='root';p=p.parent)
            if(p.type!=='atrule'||p.name.toLowerCase()!=='media'||!onScreen(p.params,width)) return;
          for(const selector of rule.selectors.map(tidy).filter(s=>wanted.has(s))) {
            for(const d of rule.nodes) if(d.type==='decl') {
              const key=selector+'|'+d.prop.toLowerCase(), previous=values.get(key);
              if(!previous?.important || d.important) values.set(key,d);
            }
          }
        });
      }
      for(const [s,p,desktop,mobile=desktop] of layout) {
        const d=values.get(s+'|'+p), value=d && tidy(d.value)+(d.important?'!important':'');
        assert.equal(value,width<=760?mobile:desktop,`${slug}: ${s} { ${p} } at ${width}px (${scriptingEnabled?'default':'no-JS'} head)`);
      }
    }
  }
}
