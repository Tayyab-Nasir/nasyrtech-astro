// TorontoReconciliation's direct MP4 is also its no-JS/new-tab fallback. This
// tiny enhancement mounts native controls synchronously in the trusted gesture;
// neither React nor GSAP/Three is needed by a city guide.
export function installTorontoFilm(main: HTMLElement) {
  const link=main.querySelector<HTMLAnchorElement>('.market-film-play');if(!link)return;
  link.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
    event.preventDefault();
    const player=document.createElement('video');player.src=link.href;player.poster=link.querySelector('img')!.src;
    player.width=800;player.height=900;player.controls=true;player.playsInline=true;player.preload='none';player.tabIndex=0;
    player.setAttribute('aria-label','When two records disagree, a four-second reconciliation example');player.setAttribute('aria-describedby','reconciliation-description');
    const track=document.createElement('track');track.kind='captions';track.srclang='en';track.label='English';track.src='/videos/toronto-reconciliation.vtt';player.append(track);
    let status: HTMLParagraphElement | undefined;
    const fallback=()=>{if(status)return;status=document.createElement('p');status.setAttribute('role','status');
      const direct=document.createElement('a');direct.href=link.href;direct.textContent='open the video file';status.append('Use the player controls or ',direct,'.');player.after(status);};
    player.addEventListener('error',fallback);player.addEventListener('play',()=>{status?.remove();status=undefined;});
    link.replaceWith(player);player.focus({preventScroll:true});void player.play().catch(fallback);
  });
}
