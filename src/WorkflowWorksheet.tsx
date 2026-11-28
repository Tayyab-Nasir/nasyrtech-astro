import { useEffect, useRef, useState } from 'react';
import { useSiteCounts } from './SiteAnalytics';
import { ArrowUpRight, DownloadSimple, Plus } from '@phosphor-icons/react';
import { campaignName, workflowCampaignSource } from '../shared/workflow-campaign';
import { AnimatedWords } from './MotionExperience';
import { requestedMarket } from './market-index';
import { offerings, offeringContact } from './service-offerings';
import { assessWorkflow, duration, examples, fields, keepWorksheetForContact, setupRecovery, validField, workflowDecision, worksheetNote, type Workflow } from './workflow-worksheet';
import './workflow-worksheet.css';

const contact = offeringContact(offerings.find(item => item.slug === 'workflow-automation')!);

export function WorkflowWorksheet() {
  const worksheet = useRef<HTMLElement>(null);
  const {choice, count} = useSiteCounts();
  const [tasks, setTasks] = useState<Workflow[]>(examples);
  const [active, setActive] = useState(1);
  const [draftId, setDraftId] = useState('');
  const [contactHref, setContactHref] = useState(contact);
  const task = tasks.find(item => item.id === active)!;
  const results = tasks.map(item => ({ task: item, result: assessWorkflow(item) }));
  const pilot = results.filter(entry => entry.task.ready && entry.result && entry.result.saved > 0)
    .sort((a, b) => b.result!.saved - a.result!.saved || a.result!.weeks! - b.result!.weeks!)[0];
  const label = (item: Workflow) => item.name.trim() || 'Workflow ' + item.id;

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const target = new URL(contact, window.location.origin);
    const market = requestedMarket(query);
    if (market) target.searchParams.set('market', market.slug);
    const source = workflowCampaignSource(query);
    if (source) {
      target.searchParams.set('utm_campaign', campaignName);
      target.searchParams.set('utm_medium', 'organic_social');
      target.searchParams.set('utm_source', source);
    }
    const id = crypto.randomUUID();
    target.searchParams.set('worksheet', id);
    setDraftId(id);
    setContactHref(target.pathname + target.search + target.hash);
  }, []);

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
    setTasks(items => items.map(item => item.id === active ? { ...item, ...changes } : item));
  }
  function addTask() {
    if (tasks.length >= 3) return;
    const id = Math.max(...tasks.map(item => item.id)) + 1;
    setTasks([...tasks, { id, name: '', runs: '', manual: '', review: '', percent: '', extra: '', setup: '', ready: false }]);
    setActive(id);
  }
  function download() {
    const note = 'First workflow worksheet | NasyrTech\nPlanning estimates from the entered assumptions\n\n'
      + worksheetNote(tasks) + '\n\nWeekly time released = cases × (manual minutes − review minutes − exception rate × extra minutes).\n'
      + 'Setup recovery in weeks = setup hours × 60 ÷ weekly minutes released.\n'
      + 'Confirm the rule, name the exception owner and measure a pilot before rollout.\nhttps://www.nasyrtech.com/services/workflow-automation/#time-savings';
    const url = URL.createObjectURL(new Blob([note], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url; link.download = 'nasyrtech-workflow-worksheet.txt';
    document.body.append(link); link.click(); link.remove();
    count('worksheet_download');
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <section ref={worksheet} className="section workflow-worksheet" id="time-savings" aria-labelledby="worksheet-title">
    <div className="worksheet-heading"><h2 id="worksheet-title"><AnimatedWords text="What should you automate first?"/></h2>
      <p>Compare the time your team spends on up to three workflows. Allow for the people who review routine cases and fix exceptions.</p></div>
    <div className="worksheet-board">
      <div className="worksheet-editor">
        <div className="worksheet-picker" role="group" aria-label="Choose a workflow to edit">
          {tasks.map((item, i) => <button key={item.id} type="button" aria-pressed={item.id === active} onClick={() => setActive(item.id)}>Workflow {i + 1}</button>)}
          {tasks.length < 3 && <button type="button" onClick={addTask} aria-label="Add a workflow"><Plus size={16} aria-hidden="true"/> Add</button>}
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
        {tasks.length > 1 && <button type="button" className="worksheet-remove" onClick={() => {
          const rest = tasks.filter(item => item.id !== active); setTasks(rest); setActive(rest[0].id);
        }}>Remove this workflow</button>}
      </div>
      <div className="worksheet-results">
        <h3>Weekly time comparison</h3>
        <div aria-live="polite" aria-atomic="true" className="worksheet-estimates">{results.map(({task: item, result}) =>
          <div className="worksheet-result" key={item.id}>
            <div className="worksheet-result-name"><strong>{label(item)}</strong><span>{result ? workflowDecision(item, result.saved) : 'Inputs incomplete'}</span></div>
            {result ? <><p className="worksheet-figure">{duration(Math.abs(result.saved))}<span> {result.saved < 0 ? 'added' : 'released'} / week</span></p>
              <p className="worksheet-calculation">{duration(result.current)} today · {duration(result.future)} after automation<br/>Setup recovery: {setupRecovery(result.weeks)}</p></>
              : <p className="worksheet-calculation">Enter all six values. Cases must be whole numbers and the exception rate must be between 0 and 100%.</p>}
          </div>)}</div>
        <p className="worksheet-recommendation">{pilot ? <>Pilot <strong>{label(pilot.task)}</strong> first. It has the largest estimated time saving among workflows with a rule and an owner.</>
          : 'Choose a pilot once a workflow saves time, has a repeatable rule and has an owner for exceptions.'}</p>
        <div className="worksheet-actions"><button type="button" onClick={download}><DownloadSimple size={18} aria-hidden="true"/>Download worksheet</button>
          <a href={contactHref} onClick={() => { if (draftId) keepWorksheetForContact(draftId, 'First workflow worksheet\n' + worksheetNote(tasks)); count('worksheet_brief_start'); }}>Use in my project brief <ArrowUpRight size={18} aria-hidden="true"/></a></div>
      </div>
    </div>
    <details className="worksheet-method"><summary>How the estimate works</summary>
      <p>For each case, subtract routine review time and the expected extra time for exceptions from today’s manual time. Multiply that difference by cases per week. Divide one-time setup minutes by weekly minutes released to estimate when the setup effort is recovered.</p>
      <p>For example, 25 enquiries at 6 minutes each take 150 minutes a week. A 1-minute review on each enquiry plus 4 extra minutes on 5 exceptions takes 45 minutes. That releases an estimated 1 hour 45 minutes a week. A four-hour setup would recover its time in about 2.3 weeks.</p>
      <p>This estimates staff time. Software fees, ongoing maintenance and cash savings require a separate budget. In a pilot, record manual touches, misrouted cases and who resolved them.</p>
    </details>
    <details className="worksheet-method worksheet-film"><summary>Watch a lead-routing example (28 seconds)</summary>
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
