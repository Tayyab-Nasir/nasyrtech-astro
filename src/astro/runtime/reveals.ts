const targets='.about-bottom p, .principles, .section-intro p, .contact-copy p, .inner-lede, .case-narrative p';
// Sample the original GSAP power3.out curve (1 - (1-t)^4) for the compositor.
const easing='linear('+Array.from({length:33},(_,i)=>(1-(1-i/32)**4).toFixed(6)).join(',')+')';
export function startReveals(root:HTMLElement) {
  const animations=new Set<Animation>(),observed=new WeakSet<Element>();
  const observer=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries)if(isIntersecting){
      observer.unobserve(target);
      const animation=target.animate([{transform:'translateY(28px)'},{transform:'translateY(0)'}],{duration:900,easing});
      animations.add(animation);animation.onfinish=()=>animations.delete(animation);
    }
  },{rootMargin:'0px 0px -8% 0px'});
  function watch(el:Element){if(!observed.has(el)){observed.add(el);observer.observe(el);}}
  root.querySelectorAll(targets).forEach(watch);
  const changes=new MutationObserver(records=>{
    for(const {addedNodes,target} of records){
      if(target instanceof Element && target.closest('.word-group'))continue;
      for(const el of addedNodes)if(el instanceof Element){
        if(el.matches(targets))watch(el);
        if(el.childElementCount)el.querySelectorAll(targets).forEach(watch);
      }
    }
  });
  changes.observe(root,{subtree:true,childList:true});
  return ()=>{changes.disconnect();observer.disconnect();animations.forEach(a=>a.cancel());};
}
