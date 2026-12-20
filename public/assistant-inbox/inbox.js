const inbox = document.getElementById('inbox');
const announcement = document.getElementById('announcement');
const names = {consultant:'Project consultant',designer:'Brand / UI designer',developer:'Website / app developer',marketing:'Marketing specialist',animation:'Animation specialist',ai:'AI solutions specialist'};
let cursor = null;
let loaded = 0;
let loading = false;
let reviewCursor = null;
let reviewLoaded = 0;
let reviewLoading = false;
let noticeCursor = null;
let noticeLoaded = 0;
let noticeLoading = false;
let totalsRequest = 0;
let calendarConnected = false;
let emailConnected = false;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = String(text);
  if (className) node.className = className;
  return node;
}
function link(text, href, className) {
  const node = element('a', text, className);
  node.href = href;
  return node;
}
async function read(path) {
  const response = await fetch(path,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(15000)});
  let body;
  try { body = await response.json(); } catch { throw new Error('The inbox could not be reached. Please try again.'); }
  if (!response.ok) throw new Error(body.message || 'The inbox could not be reached. Please try again.');
  return body;
}
function announce(text) { announcement.textContent = text; }
function gate(title, paragraphs, action) {
  const wrap=element('div',null,'gate');
  const heading=element('h2',title);
  const copy=element('div',null,'gate-copy');
  paragraphs.forEach(item=>copy.append(item));
  if(action)copy.append(action);
  wrap.append(heading,copy);
  inbox.replaceChildren(wrap);
  inbox.setAttribute('aria-busy','false');
  announce(title);
}
function addDetail(list, label, value, href) {
  if(!value)return;
  const pair=element('div');
  pair.append(element('dt',label));
  const detail=element('dd');
  if(href){
    const anchor=link(value,href);
    if(href.startsWith('http')){anchor.target='_blank';anchor.rel='noopener noreferrer';}
    detail.append(anchor);
  } else detail.textContent=String(value);
  pair.append(detail);list.append(pair);
}
function safeWebsite(value) {
  try { const url=new URL(value); return ['http:','https:'].includes(url.protocol)&&!url.username&&!url.password?url.href:null; } catch { return null; }
}
function safeMeet(value) {
  try {const url=new URL(value);return url.protocol==='https:'&&url.hostname==='meet.google.com'&&!url.username&&!url.password&&!url.port?url.href:null;} catch {return null;}
}
function utcInstant(value) {
  if(!Number.isSafeInteger(value))return '';
  try{return `${new Date(value).toISOString().replace('T',' ').replace('.000Z','')} UTC`;}catch{return '';}
}
function shortDate(value) {
  const date=new Date(Number(value));
  return Number.isFinite(date.getTime())?new Intl.DateTimeFormat(undefined,{year:'numeric',month:'short',day:'numeric'}).format(date):'Date unavailable';
}
function leadQualification(item) {
  const group = element('div',null,'qualification');
  const form = element('form',null,'qualification-controls');
  const select = element('select');
  select.id = 'qualification-' + item.id;
  const label = element('label','Lead qualification');
  label.htmlFor = select.id;
  const guidance = element('p','Qualify one reachable buyer per project with a concrete service need. Exclude duplicates, spam and tests.','qualification-help');
  guidance.id = select.id + '-help';
  select.setAttribute('aria-describedby', guidance.id);
  for (const [value, title] of [['unreviewed','Unreviewed'],['qualified','Qualified'],['excluded','Excluded or duplicate']]) {
    const option = element('option',title);
    option.value = value;
    select.append(option);
  }
  select.value = item.qualification || 'unreviewed';
  const save = element('button','Save review','secondary');
  save.type = 'submit';
  const message = element('p','','qualification-status');
  message.setAttribute('role','status');
  select.addEventListener('change', () => {
    message.textContent = select.value === (item.qualification || 'unreviewed') ? '' : 'Unsaved change.';
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (select.disabled) return;
    const qualification = select.value;
    const title = select.selectedOptions[0].textContent;
    select.disabled = true;
    save.setAttribute('aria-disabled','true');
    message.textContent = 'Saving review…';
    try {
      const config = await read('/api/assistant/config');
      const response = await fetch('/api/assistant/admin/lead-qualification', {
        method:'POST', credentials:'same-origin', cache:'no-store', signal:AbortSignal.timeout(15000),
        headers:{'Content-Type':'application/json','X-Assistant-CSRF':config.csrf},
        body:JSON.stringify({reference:'NT-' + item.id,qualification}),
      });
      const result = await response.json();
      if (!response.ok || result.qualification !== qualification) throw new Error('Unconfirmed review');
      item.qualification = result.qualification;
      message.textContent = 'Saved as ' + title.toLowerCase() + '.';
      void loadEnquiryTotals();
    } catch {
      message.textContent = 'Could not confirm the change. Save again or refresh the inbox to check.';
    } finally {
      select.disabled = false;
      save.removeAttribute('aria-disabled');
    }
  });
  form.append(select, save);
  group.append(label, guidance, form, message);
  return group;
}
function card(item) {
  const article=element('article',null,'card');
  const top=element('div',null,'card-top');
  const state=item.booking_state==='held'&&Number(item.booking_hold_until)<=Date.now()?'expired':item.booking_state;
  const stateLabels={confirmed:'Meeting on calendar',uncertain:'Booking needs review',submitting:'Booking in progress',held:'Time held',cancelled:'Meeting cancelled',expired:'Hold expired',rejected:'Booking not accepted',unavailable:'Time unavailable'};
  top.append(element('span',stateLabels[state]||(item.status==='meeting_requested'?'Meeting requested':'Project enquiry'),'badge'),element('time',shortDate(item.created_at)));
  const contact=element('dl',null,'details');
  const replyTo=`mailto:${encodeURIComponent(item.email).replace('%40','@')}`;
  addDetail(contact,'PHONE',item.phone,`tel:${(item.phone||'').replace(/[^+\d]/g,'')}`);
  addDetail(contact,'EMAIL',item.email,replyTo);
  addDetail(contact,'COMPANY',item.company);
  article.append(top,element('h2',`${item.first_name} ${item.last_name}`),contact,element('p',item.offering_title||'Service to be discussed','service'),element('p',item.brief,'brief'));
  const details=element('dl',null,'details');
  addDetail(details,'CURRENT WEBSITE',item.website,safeWebsite(item.website));
  addDetail(details,'SPECIALIST',names[item.specialist]||'Project consultant');
  addDetail(details,'PACKAGE',item.plan);
  addDetail(details,'TIME ZONE',item.timezone);
  addDetail(details,'PREFERRED TIME',item.preferred_time?`${String(item.preferred_time).replace('T',' ')} · ${item.timezone}`:'');
  addDetail(details,'SELECTED INSTANT',utcInstant(item.preferred_at));
  if(state==='confirmed'){
    const meet=item.booking_conference==='ready'?safeMeet(item.booking_meet_url):null;
    addDetail(details,'MEET',meet?'Open Google Meet':`Link ${item.booking_conference==='ready'?'unavailable':item.booking_conference||'pending'}`,meet);
  }
  const emailStates={pending:'Pending',sending:'Sending; review if it does not finish',accepted:'Accepted by provider; delivery not verified',uncertain:'Outcome uncertain; needs review',rejected:'Not accepted by provider',cancelled:'Cancelled'};
  addDetail(details,'VISITOR NOTIFICATION',emailStates[item.visitor_email_state]);
  addDetail(details,'STUDIO NOTIFICATION',emailStates[item.owner_email_state]);
  article.append(details,leadQualification(item));
  const bottom=element('div',null,'card-bottom');
  bottom.append(element('span',`Reference NT-${item.id}`));
  bottom.append(link('Reply by email ↗',replyTo));
  article.append(bottom);
  return article;
}
async function checkBooking(reference,button,message) {
  button.disabled=true;message.textContent='Checking the calendar…';
  try {
    const config=await read('/api/assistant/config');
    const response=await fetch('/api/assistant/admin/reconcile',{method:'POST',credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(35000),
      headers:{'Content-Type':'application/json','X-Assistant-CSRF':config.csrf},body:JSON.stringify({reference})});
    let result;try{result=await response.json();}catch{throw new Error('The calendar could not be checked.');}
    if(!response.ok)throw new Error(result.message||'The calendar could not be checked.');
    if(['held','submitting','uncertain','not_found'].includes(result.state)){
      message.textContent='The result is still unconfirmed. No new invitation was sent; review the calendar before taking further action.';
      announce(message.textContent);return;
    }
    announce(result.state==='cancelled'?'The calendar event is cancelled.':'Calendar status updated.');
    await Promise.all([load(true),loadReview(true),loadNotices(true)]);
  } catch(error) {
    message.textContent=error instanceof Error?error.message:'The calendar could not be checked.';
    announce('The calendar could not be checked.');
  } finally {button.disabled=false;}
}
function reviewItem(item) {
  const row=element('article',null,'review-item');
  const details=element('div',null,'review-copy');
  const state=item.state==='confirmed'?'Meet link needs checking':item.state==='submitting'?'Booking in progress':'Booking needs review';
  details.append(element('strong',state),element('p',`${item.reference} · ${utcInstant(item.start)||'Time unavailable'}`));
  if(!item.hasEnquiry)details.append(element('p','The original enquiry details were removed or expired.'));
  const action=element('div',null,'review-action');
  const message=element('p','','review-message');message.setAttribute('role','status');
  if(calendarConnected){
    const button=element('button','Check calendar','secondary');button.type='button';
    button.addEventListener('click',()=>checkBooking(item.reference,button,message));action.append(button);
  } else action.append(element('p','Connect the studio calendar to check this booking.'));
  action.append(message);row.append(details,action);return row;
}
async function sendPendingNotice(item,button,message) {
  button.disabled=true;message.textContent='Sending the pending notification…';
  try {
    const config=await read('/api/assistant/config');
    const response=await fetch('/api/assistant/admin/send-pending-notification',{method:'POST',credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(35000),
      headers:{'Content-Type':'application/json','X-Assistant-CSRF':config.csrf},body:JSON.stringify({reference:item.reference,recipientRole:item.recipientRole})});
    let result;try{result=await response.json();}catch{throw new Error('The send result could not be confirmed. Refresh before taking further action.');}
    if(!response.ok)throw new Error(result.message||'The send result could not be confirmed. Refresh before taking further action.');
    const states={accepted:'Accepted by the provider; delivery is not verified.',sending:'The notification is still in progress. Check its status before taking action.',
      uncertain:'The outcome is uncertain. Check the email provider before taking further action.',rejected:'The provider did not accept this notification.',
      cancelled:'The notification is no longer eligible to send.',unavailable:'The notification could not be prepared. Check the sender and enquiry.',
      not_found:'The notification is no longer available.',pending:'The notification is still pending. Refresh its status before taking action.'};
    const status=states[result.state]||'The send result could not be confirmed. Refresh before taking further action.';
    message.textContent=status;await Promise.all([load(true),loadNotices(true)]);announce(status);
  } catch(error) {
    message.textContent=error instanceof Error?error.message:'The send result could not be confirmed. Refresh before taking further action.';
    announce(message.textContent);
  }
}
function noticeItem(item) {
  const row=element('article',null,'review-item');
  const details=element('div',null,'review-copy');
  const state={pending:'Notification pending',sending:'Notification in progress',uncertain:'Notification outcome uncertain',rejected:'Notification not accepted'}[item.state]||'Notification needs review';
  details.append(element('strong',state),element('p',`${item.reference} · ${item.kind==='enquiry'?'Project enquiry':item.kind==='request'?'Meeting request':'Confirmed meeting'} · ${item.recipientRole==='visitor'?'Visitor':'Studio'} · ${utcInstant(item.updatedAt)||'Time unavailable'}`));
  if(!item.hasEnquiry)details.append(element('p','The original enquiry details were removed or expired.'));
  const action=element('div',null,'review-action');
  if(item.state==='pending'&&item.hasEnquiry&&emailConnected){
    const button=element('button','Send pending email','secondary');button.type='button';
    const message=element('p','','review-message');message.setAttribute('role','status');
    button.addEventListener('click',()=>sendPendingNotice(item,button,message));
    action.append(button,element('p','Only this unsent notification will be submitted.'),message);
  } else if(item.state==='pending'&&item.hasEnquiry)action.append(element('p','Connect the studio email sender before sending this notification.'));
  else action.append(element('p','Check the email provider before taking action. This notice will not be resent automatically.'));
  row.append(details,action);
  return row;
}
function inboxShell() {
  const toolbar=element('div',null,'toolbar');
  const count=element('p','Loading enquiries…');count.id='inbox-count';
  const actions=element('div',null,'toolbar-actions');
  const refresh=element('button','Refresh ↻','secondary');refresh.type='button';refresh.addEventListener('click',refreshInbox);
  actions.append(refresh,link('Sign out ↗','/signout-with-chatgpt?return_to=%2Fassistant-inbox%2F'));
  toolbar.append(count,actions);
  const review=element('section',null,'review');review.id='booking-review';review.hidden=true;
  const reviewHeader=element('div',null,'review-header');reviewHeader.append(element('div',null,'review-title'),element('p','Checking the calendar never creates another invitation.'));
  reviewHeader.firstChild.append(element('span','BOOKING FOLLOW-UP','eyebrow'),element('h2','Bookings to check.'));
  const reviewItems=element('div',null,'review-items');reviewItems.id='booking-review-items';
  const reviewMessage=element('p','','message');reviewMessage.id='booking-review-message';reviewMessage.setAttribute('role','alert');
  const reviewMore=element('button','Load more bookings ↓','secondary');reviewMore.type='button';reviewMore.id='booking-review-more';reviewMore.hidden=true;reviewMore.addEventListener('click',()=>loadReview(false));
  review.append(reviewHeader,reviewItems,reviewMessage,reviewMore);
  const notices=element('section',null,'review');notices.id='notification-review';notices.hidden=true;
  const noticeHeader=element('div',null,'review-header');noticeHeader.append(element('div',null,'review-title'),element('p','Provider acceptance does not confirm delivery.'));
  noticeHeader.firstChild.append(element('span','EMAIL FOLLOW-UP','eyebrow'),element('h2','Notifications to check.'));
  const noticeItems=element('div',null,'review-items');noticeItems.id='notification-review-items';
  const noticeMessage=element('p','','message');noticeMessage.id='notification-review-message';noticeMessage.setAttribute('role','alert');
  const noticeMore=element('button','Load more notifications ↓','secondary');noticeMore.type='button';noticeMore.id='notification-review-more';noticeMore.hidden=true;noticeMore.addEventListener('click',()=>loadNotices(false));
  notices.append(noticeHeader,noticeItems,noticeMessage,noticeMore);
  const cards=element('div',null,'cards');cards.id='inbox-cards';
  const message=element('p','','message');message.id='inbox-message';message.setAttribute('role','alert');
  const moreWrap=element('div',null,'more-wrap');
  const more=element('button','Load more enquiries ↓','secondary');more.type='button';more.id='inbox-more';more.hidden=true;more.addEventListener('click',()=>load(false));
  const totals=element('section',null,'review');totals.setAttribute('aria-labelledby','enquiry-totals-title');
  const totalsHeader=element('div',null,'review-header');
  const totalsTitle=element('div',null,'review-title');
  const title=element('h2','Enquiry outcomes');title.id='enquiry-totals-title';totalsTitle.append(title);
  totalsHeader.append(totalsTitle,element('p','Two complete 28-day periods in UTC. Meeting requests are saved preferences.'));
  const totalsCards=element('div',null,'cards');totalsCards.id='enquiry-totals-cards';
  const totalsStatus=element('p','Loading enquiry outcomes…','qualification-status');
  totalsStatus.id='enquiry-totals-status';totalsStatus.setAttribute('role','status');
  totals.append(totalsHeader,totalsStatus,totalsCards);
  moreWrap.append(more);inbox.replaceChildren(toolbar,totals,review,notices,cards,message,moreWrap);
}
function periodTotalsCard(period) {
  const card=element('article',null,'card');
  card.append(element('h3',period.period==='current'?'Latest 28 days':'Prior 28 days'),
    element('p',`${period.startDate} to ${period.endDate}`,'service'));
  const metrics=element('dl',null,'details');
  const counts=[
    ['Saved enquiries',period.saved], ['Qualified enquiries',period.qualified],
    ['Excluded enquiries',period.excluded], ['Awaiting review',period.unreviewed],
    ['Project enquiries',period.projectEnquiries], ['Meeting requests',period.meetingRequests],
    ['Without a reviewed campaign label',period.withoutReviewedCampaignSource],
  ];
  for (const [label,value] of counts) addDetail(metrics,label,String(value));
  card.append(metrics,element('h4','Campaign labels from enquiries'));
  if (!period.campaignSources.length) {
    card.append(element('p','No campaign labels in this period.','qualification-help'));
    return card;
  }
  const sources=element('ul');
  for (const source of period.campaignSources) {
    sources.append(element('li',`${source.source.replaceAll('_',' ').replace(':',' · ')} — ${source.taggedEnquiries} saved, ${source.qualified} qualified`,'qualification-help'));
  }
  card.append(sources);
  return card;
}
async function loadEnquiryTotals() {
  const request=++totalsRequest;
  const cards=document.getElementById('enquiry-totals-cards');
  const status=document.getElementById('enquiry-totals-status');
  if (!cards || !status) return;
  status.textContent='Loading enquiry outcomes…';
  try {
    const data=await read('/api/assistant/admin/enquiry-totals');
    if (request!==totalsRequest) return;
    cards.replaceChildren(...data.periods.slice().reverse().map(periodTotalsCard));
    status.textContent='';
  } catch {
    if (request!==totalsRequest) return;
    cards.replaceChildren();
    status.textContent='Enquiry outcomes are unavailable. Refresh to try again.';
  }
}
function refreshInbox() {
  return Promise.all([load(true),loadReview(true),loadNotices(true),loadEnquiryTotals()]);
}
async function loadNotices(reset) {
  if(noticeLoading)return;
  noticeLoading=true;
  const section=document.getElementById('notification-review'),items=document.getElementById('notification-review-items'),message=document.getElementById('notification-review-message'),more=document.getElementById('notification-review-more');
  message.textContent='';more.disabled=true;
  try {
    const path='/api/assistant/admin/notification-review'+(!reset&&noticeCursor?`?cursor=${encodeURIComponent(noticeCursor)}`:'');
    const data=await read(path);
    if(reset){items.replaceChildren();noticeLoaded=0;}
    for(const item of data.notifications)items.append(noticeItem(item));
    noticeLoaded+=data.notifications.length;noticeCursor=data.nextCursor;
    section.hidden=noticeLoaded===0;more.hidden=!noticeCursor;
  }catch(error){section.hidden=false;message.textContent=error instanceof Error?error.message:'Notification review could not be reached.';more.hidden=true;}
  finally{noticeLoading=false;more.disabled=false;}
}
async function loadReview(reset) {
  if(reviewLoading)return;
  reviewLoading=true;
  const section=document.getElementById('booking-review'),items=document.getElementById('booking-review-items'),message=document.getElementById('booking-review-message'),more=document.getElementById('booking-review-more');
  message.textContent='';more.disabled=true;
  try {
    const path='/api/assistant/admin/booking-review'+(!reset&&reviewCursor?`?cursor=${encodeURIComponent(reviewCursor)}`:'');
    const data=await read(path);
    if(reset){items.replaceChildren();reviewLoaded=0;}
    for(const item of data.bookings)items.append(reviewItem(item));
    reviewLoaded+=data.bookings.length;reviewCursor=data.nextCursor;
    section.hidden=reviewLoaded===0;more.hidden=!reviewCursor;
  }catch(error){section.hidden=false;message.textContent=error instanceof Error?error.message:'Booking review could not be reached.';more.hidden=true;}
  finally{reviewLoading=false;more.disabled=false;}
}
async function load(reset) {
  if(loading)return;
  loading=true;inbox.setAttribute('aria-busy','true');
  const more=document.getElementById('inbox-more');const count=document.getElementById('inbox-count');const cards=document.getElementById('inbox-cards');const message=document.getElementById('inbox-message');
  message.textContent='';more.disabled=true;
  try {
    const path='/api/assistant/admin/leads'+(!reset&&cursor?`?cursor=${encodeURIComponent(cursor)}`:'');
    const data=await read(path);
    if(reset){cards.replaceChildren();loaded=0;}
    for(const item of data.leads)cards.append(card(item));
    loaded+=data.leads.length;cursor=data.nextCursor;
    if(!loaded){
      const empty=element('div',null,'empty');empty.append(element('h2','A little quiet in here.'),element('p','When visitors send a project enquiry or request a meeting through your assistant, it will appear here.'));
      cards.replaceChildren(empty);
    }
    count.textContent=loaded?`${loaded} ${loaded===1?'enquiry':'enquiries'} loaded`:'No enquiries yet';
    more.hidden=!cursor;announce(count.textContent);
  } catch(error) {
    message.textContent=error instanceof Error?error.message:'The inbox could not be reached. Please try again.';
    announce('The inbox could not be refreshed.');
  } finally { loading=false;more.disabled=false;inbox.setAttribute('aria-busy','false'); }
}
async function start() {
  try {
    const session=await read('/api/assistant/admin/session');
    if(!session.signedIn){
      gate('Your studio. Your inbox.',[element('p','Sign in to review enquiries. Access is limited to the account approved by NasyrTech.')],link('Sign in with ChatGPT ↗','/signin-with-chatgpt?return_to=%2Fassistant-inbox%2F','primary'));
    } else if(!session.configured){
      const id=element('code',session.userId);
      gate('One last connection.',[element('p','The studio inbox still needs to be linked to the approved owner account.'),element('p','Use the account ID below to complete the server configuration.'),id,element('p','This identifier belongs to your account on this site.','detail')],link('Sign out ↗','/signout-with-chatgpt?return_to=%2Fassistant-inbox%2F','secondary'));
    } else if(!session.authorized){
      gate('This inbox is private.',[element('p','This account does not have access to the studio inbox. Sign in with the approved owner account to continue.')],link('Sign out ↗','/signout-with-chatgpt?return_to=%2Fassistant-inbox%2F','secondary'));
    } else { calendarConnected=session.calendarConnected===true;emailConnected=session.emailConnected===true;inboxShell();await refreshInbox(); }
  } catch(error) {
    gate('The inbox is unavailable.',[element('p',error instanceof Error?error.message:'Please try again shortly.')],link('Reload page ↻','/assistant-inbox/','secondary'));
  }
}
// A restored page must recheck the current Sites identity before displaying data.
window.addEventListener('pagehide',()=>{inbox.replaceChildren();inbox.setAttribute('aria-busy','true');});
window.addEventListener('pageshow',event=>{if(event.persisted)void start();});
void start();
