import { createElement, useEffect, useLayoutEffect, useRef, useState, type ReactElement } from 'react';
import { useSiteCounts } from './worksheet-events';
import { ArrowUpRight, DownloadSimple, Plus } from '@phosphor-icons/react';
import { AnimatedWords } from './astro/WordMotion';
import { markets } from './market-index';
import { changeWorksheetRows, downloadWorksheet, initialWorksheetRows, prepareWorksheet, readEditor, saveWorksheet, worksheetPreview } from './astro/native/worksheet-handoff';
import { fields, validField, type Workflow } from './workflow-worksheet';
import './workflow-worksheet.css';

// Ship only canonical slugs to the early link, not the entire market copy/catalog.
const marketSlugs = markets.map(m => m.slug).join(' ');

export function WorkflowWorksheet({ contact, native = false }: { contact:string; native?:boolean }) {
  const worksheet = useRef<HTMLElement>(null);
  const {choice, count} = useSiteCounts();
  const [{tasks,active}, setRows] = useState(initialWorksheetRows);
  const [adopted, setAdopted] = useState(false);

  const task = tasks.find(item => item.id === active)!;
  const preview = worksheetPreview<ReactElement>(tasks,(tag,cls,children,key)=>createElement(tag,{className:cls??undefined,key},...children));

  useLayoutEffect(() => {
    const section = worksheet.current!;
    // Adopt native edits in the first commit, before an unrelated render can
    // reset the controlled inputs. Do not mount a second tree or touch the film.
    const state = prepareWorksheet(section);
    setRows({tasks:readEditor(section, state),active:state.active});
    state.live = true; state.controls = undefined;
    setAdopted(true);
  }, []);
  useLayoutEffect(() => {
    if (!adopted) return;
    const state = prepareWorksheet(worksheet.current!);
    state.tasks = tasks; state.active = active;
  }, [adopted, tasks, active]);

  useEffect(() => {
    const section = worksheet.current;
    if (choice !== 'on' || !section) return;
    function countWhenVisible() {
      const rect = section!.getBoundingClientRect();
      if (rect.height > 0 && rect.top < window.innerHeight && rect.bottom > 0) count('worksheet_open');
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) countWhenVisible();
    });
    observer.observe(section);
    countWhenVisible();
    document.addEventListener('visibilitychange', countWhenVisible);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', countWhenVisible);
    };
  }, [choice, count]);

  function update(changes: Partial<Workflow>) {
    setRows(rows => ({...rows,tasks:rows.tasks.map(item => item.id === rows.active ? {...item,...changes} : item)}));
  }
  function download() {
    const section = worksheet.current!;
    downloadWorksheet(readEditor(section,prepareWorksheet(section)));
    count('worksheet_download');
  }

  return <section ref={worksheet} className="section workflow-worksheet" data-worksheet-native={native || undefined} data-inner-contact={contact} data-worksheet-markets={marketSlugs} id="time-savings" aria-labelledby="worksheet-title">
    <div className="worksheet-heading"><h2 id="worksheet-title"><AnimatedWords text="What should you automate first?"/></h2>
      <p>Compare the time your team spends on up to three workflows. Allow for the people who review routine cases and fix exceptions.</p></div>
    <div className="worksheet-board">
      <div className="worksheet-editor">
        <div className="worksheet-picker" role="group" aria-label="Choose a workflow to edit">
          {tasks.map((item, i) => <button key={item.id} type="button" suppressHydrationWarning aria-pressed={item.id === active} onClick={() => setRows(rows => ({...rows,active:item.id}))}>{'Workflow ' + (i + 1)}</button>)}
          {tasks.length < 3 && <button type="button" onClick={() => setRows(rows => changeWorksheetRows(rows,'add'))} aria-label="Add a workflow"><Plus size={16} aria-hidden="true"/> Add</button>}
        </div>
        <label className="worksheet-name">Workflow name<input maxLength={72} value={task.name} onChange={event => update({ name: event.target.value })} placeholder="Name the task"/></label>
        <p className="worksheet-input-help">The two examples are editable. Use timings from a typical week.</p>
        <div className="worksheet-fields">
          {fields.map(field => <label key={field.key}>{field.label}
            <input type="number" inputMode={field.key === 'runs' ? 'numeric' : 'decimal'} min="0" max={field.max}
              step={field.key === 'runs' ? '1' : 'any'} value={task[field.key]}
              aria-invalid={task[field.key] !== '' && !validField(field.key, task[field.key]) || undefined}
              onChange={event => update({ [field.key]: event.target.value })}/>
          </label>)}
        </div>
        <label className="worksheet-owner"><input type="checkbox" checked={task.ready} onChange={event => update({ ready: event.target.checked })}/>
          <span>We have a repeatable rule and a person responsible for exceptions.</span></label>
        {tasks.length > 1 && <button type="button" className="worksheet-remove" onClick={() => setRows(rows => changeWorksheetRows(rows,'remove'))}>Remove this workflow</button>}
      </div>
      <div className="worksheet-results">
        <h3>Weekly time comparison</h3>
        <div aria-live="polite" aria-atomic="true" className="worksheet-estimates">{preview.cards}</div>
        <p className="worksheet-recommendation">{preview.recommendation}</p>
        <div className="worksheet-actions"><button type="button" onClick={download}><DownloadSimple size={18} aria-hidden="true"/>Download worksheet</button>
          <a href={contact} suppressHydrationWarning onClick={e => { saveWorksheet(worksheet.current!, e.nativeEvent); count('worksheet_brief_start'); }}>Use in my project brief <ArrowUpRight size={18} aria-hidden="true"/></a></div>
      </div>
    </div>
    <details className="worksheet-method" suppressHydrationWarning><summary>How the estimate works</summary>
      <p>For each case, subtract routine review time and the expected extra time for exceptions from today’s manual time. Multiply that difference by cases per week. Divide one-time setup minutes by weekly minutes released to estimate when the setup effort is recovered.</p>
      <p>For example, 25 enquiries at 6 minutes each take 150 minutes a week. A 1-minute review on each enquiry plus 4 extra minutes on 5 exceptions takes 45 minutes. That releases an estimated 1 hour 45 minutes a week. A four-hour setup would recover its time in about 2.3 weeks.</p>
      <p>This estimates staff time. Software fees, ongoing maintenance and cash savings require a separate budget. In a pilot, record manual touches, misrouted cases and who resolved them.</p>
    </details>
    <details className="worksheet-method worksheet-film" suppressHydrationWarning><summary>Watch a lead-routing example (28 seconds)</summary>
      <div className="worksheet-film-body">
        <video controls playsInline preload="none" width="360" height="640" poster="/images/services/first-workflow-poster.webp" aria-label="From a website enquiry to a named owner">
          <source src="/videos/first-workflow.mp4" type="video/mp4"/>
          <track kind="captions" srcLang="en" label="English" src="/videos/first-workflow.vtt"/>
        </video>
        <div><h3>From a form to a person</h3>
          <p>In this example, a teammate copies a website request and forwards it. A rule sends website redesigns to the web specialist. A missing service choice sends the enquiry to intake for review.</p>
          <p>Count manual touches per enquiry and requests that reach the wrong person or nobody at all. Compare both counts before and after the pilot.</p>
          <a className="text-link" href="/videos/first-workflow.vtt">Read the timed captions</a>
        </div>
      </div>
    </details>
    <noscript><p>Use the worked example and formula above. Enable JavaScript to compare your own workflows and download your worksheet.</p></noscript>
  </section>;
}
