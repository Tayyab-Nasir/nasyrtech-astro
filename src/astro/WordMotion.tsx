/// <reference types="vite/client" />
import { useContext, useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { HydratedWords, useSiteMotion } from './MotionPreference';

export function RollLetters({ text, singleVisibleRow = false, eager = false }: { text: string; singleVisibleRow?: boolean; eager?: boolean }) {
  const enabled = useSiteMotion();
  // Static sections keep their words and line boxes. The shared observer builds
  // individual animated letters only for a heading about to move.
  const inIsland=useContext(HydratedWords);
  if (import.meta.env?.SSR && !inIsland && !eager) {
    const words=text.split(' ');
    return <><span className="sr-only">{text}</span><span aria-hidden="true" data-nosnippet="" data-roll-text={singleVisibleRow?'single':'double'}>{words.map((word,i)=><span className="roll-word" key={i}><span className="roll-window roll-rest">{word}</span>{i<words.length-1?' ':''}</span>)}</span></>;
  }
  let position = 0;
  return <><span className="sr-only">{text}</span><span aria-hidden="true" data-nosnippet="">{text.split(" ").map((word, wi, words) => {
    const start = position;
    position += word.length + 1;
    return <span className="roll-word" key={wi}>{[...word].map((letter, i) => {
      const delay=enabled?Math.min(.24, Math.abs(start+i-(text.length-1)/2)*.018):0;
      return <span className="roll-window" key={i}><span className={`roll-glyph ${singleVisibleRow?'single-row':''}`} style={{transitionDelay:`${delay}s`}}><span>{letter}</span><span>{letter}</span></span></span>;
    })}{wi < words.length-1 ? " " : ""}</span>;
  })}</span></>;
}

export function AnimatedWords({ text, play = true, singleVisibleRow = false, eager = false }: { text: string; play?: boolean; singleVisibleRow?: boolean; eager?: boolean }) {
  const enabled = useSiteMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { margin: "0px 0px -8% 0px" });
  const [rolled,setRolled]=useState(false),frame=useRef(0),secondFrame=useRef(0);
  const roll = () => {
    if(!enabled||!play)return;
    setRolled(false);cancelAnimationFrame(frame.current);cancelAnimationFrame(secondFrame.current);
    frame.current=requestAnimationFrame(()=>{secondFrame.current=requestAnimationFrame(()=>setRolled(true));});
  };
  useEffect(() => {
    setRolled(inView&&enabled&&play);
  }, [inView, enabled, play, text]);
  useEffect(()=>()=>{cancelAnimationFrame(frame.current);cancelAnimationFrame(secondFrame.current);},[]);
  return <span className="word-group animated-words" ref={ref} data-rolled={rolled&&enabled} onPointerEnter={roll}><RollLetters text={text} singleVisibleRow={singleVisibleRow} eager={eager}/></span>;
}
