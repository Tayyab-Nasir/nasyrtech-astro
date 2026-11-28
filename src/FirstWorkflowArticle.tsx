export default function FirstWorkflowArticle() {
  return <article className="resource-article">
    <header className="section resource-article-header">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/resources/">Resources</a><span>/</span><span aria-current="page">Your first automation</span></nav>
      <p className="resource-kicker">Guide · Workflow automation · <time dateTime="2026-11-21">November 21, 2026</time></p>
      <h1>Which workflow should a small business automate first?</h1>
      <p className="resource-intro">A practical way to compare repetitive work, protect human decisions and test one small improvement.</p>
      <p className="resource-byline">By NasyrTech</p>
    </header>
    <figure className="section resource-article-image"><img src="/images/resources/choose-first-workflow.webp" alt="A hand selects a task card for a miniature workflow on a tabletop" width="1440" height="810" decoding="async"/><figcaption>Illustration created for NasyrTech.</figcaption></figure>
    <div className="section resource-reading">
      <p className="resource-lead">The best first workflow to automate is usually a repeated task with a clear starting point, consistent information and an owner who can check the result. Choose a small step you can reverse or review, then measure what happens before connecting more systems.</p>
      <p>A team might want to automate enquiries, invoicing, follow-up and reporting all at once. When something goes wrong, it can then be hard to see which step failed and who should fix it. A narrow pilot gives you a way to learn without rebuilding the business around an untested process.</p>
      <h2>List the work that interrupts the day</h2>
      <p>For one week, ask the people doing the work to note repeated handoffs. Record what starts the task, where information comes from, what happens next and who handles exceptions. Candidates might include moving a form enquiry into a shared queue, reminding an owner about an overdue quote, or collecting invoice information for a person to review.</p>
      <p>Do not collect customer names or confidential details in the comparison worksheet. A count and a short description are sufficient to identify the process.</p>
      <h2>Compare candidates with five questions</h2>
      <p>Give each task a score from 0 to 2 for each question: 0 means not ready, 1 means partly ready and 2 means ready. These are planning prompts, not a validated statistical model.</p>
      <ol><li><strong>Frequency:</strong> Does it happen often enough to justify setup and maintenance?</li><li><strong>Consistency:</strong> Are the trigger and required information usually the same?</li><li><strong>Ownership:</strong> Is someone responsible for the result and exceptions?</li><li><strong>Review:</strong> Can a person catch or reverse an error before it matters?</li><li><strong>Access:</strong> Can the workflow use only the information and permissions it needs?</li></ol>
      <p>A high total starts a conversation; it does not approve the automation. A low review or access score is a reason to resolve that issue first, even if the task happens frequently.</p>
      <p><a href="/downloads/workflow-pilot-scorecard.csv" download>Download the workflow pilot scorecard (CSV)</a>. Open it in your spreadsheet app to compare candidates, assign a reviewer and record baseline and pilot measures. The three examples are fictional. Leave customer information out of the worksheet.</p>
      <h2>A fictional print-shop example</h2>
      <p>A print shop receives quote requests by email. An employee copies contact details into a shared list, chooses an owner and flags missing artwork. A pilot could create a review item when an email is tagged as a quote request. It could show the subject, a link to the source message and a proposed owner. A person would confirm the details and assign the work.</p>
      <p>The pilot would not promise a delivery date, approve artwork or send a price. Those decisions remain with the people responsible. Requests without a clear owner or with an exception go into a review queue. This example is illustrative, not a client project or result.</p>
      <h2>Define the result and the fallback</h2>
      <p>Before building, agree on the trigger, expected result, owner, exception path and a fallback if the integration is unavailable. Test missing fields, duplicates and unexpected requests. Keep a log useful for investigation without copying more customer information than the team needs.</p>
      <p>If an AI tool drafts a response, decide what information it may access, whether it can send anything and who reviews the draft. Review the provider’s terms, access controls and retention settings before connecting customer information. The UK ICO’s <a href="https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-protection-principles/a-guide-to-the-data-protection-principles/data-minimisation/" target="_blank" rel="noopener noreferrer">data minimisation guidance</a> describes limiting personal data to what is necessary for its purpose; applicable obligations depend on your circumstances.</p>
      <h2>Measure the pilot against the original process</h2>
      <p>Record a baseline before launch: the number of tasks handled, time spent on the selected step, errors found and how long an item waits for an owner. Compare the same measures over an agreed pilot period, including any new review and maintenance time. If there is not enough data, say so rather than treating an estimate as a result.</p>
      <p>Ask the team whether exceptions are easier to see and whether customers received a clear next step. A successful pilot may be worth extending; an unreliable one may need to be changed or stopped.</p>
      <h2>What should stay with a person?</h2>
      <p>Keep decisions with a person where an error has a significant consequence, rules are unclear or a customer needs judgement. Examples include approving a quote, deciding on an exception, checking a sensitive reply or making a final production decision. Automation can prepare information without making the decision on the team’s behalf.</p>
      <p>For a related checklist, read <a href="/resources/website-enquiry-handoff/">how to prevent missed website enquiries</a>. To discuss a process, explore <a href="/services/workflow-automation/">NasyrTech’s workflow automation service</a> or <a href="/contact/">contact the team</a>.</p>
    </div>
  </article>;
}
