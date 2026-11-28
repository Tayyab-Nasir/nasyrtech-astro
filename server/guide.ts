import type { AssistantReply, ChatTurn } from '../shared/assistant';
import { explicitCatalogMatches, hasExistingServiceContext, retrieveCatalog, specialistFor } from './catalog';
import { findSiteAnswer } from './knowledge';
import { requestedSpecialist, requestsMeeting } from './meeting-intent';

// This deliberately limited, clearly labelled fallback never impersonates AI.
// It offers published catalog cards only when a visitor supplies a service hint.
export function answerGuide(messages: ChatTurn[], page: string, calendarConnected = false, leadCapture = true): AssistantReply {
  const latest = messages.at(-1)!.content;
  const history = messages.filter(message => message.role === 'user').slice(-5,-1).map(message => message.content);
  const base: AssistantReply = {
    mode: 'guide', offerings: [], contextOffering:'', suggestions: ['Explore website design', 'Explore branding', 'Explore AI automation'],
    nextStep: 'question', specialist: 'consultant', sources: [{title: 'Explore all services', href: '/services/'}],
    reply: 'I can guide you through NasyrTech’s published services and packages. What would you like to build or improve?',
  };
  const bothApps=/\bboth\b/i.test(latest)&&/\bweb\b/i.test(latest)&&/\bmobile\b/i.test(latest);
  const explicit=explicitCatalogMatches(latest,history);
  const multiple=explicit.length>1&&!hasExistingServiceContext(latest,history);
  const selected = retrieveCatalog(latest,page,history).slice(0,bothApps||multiple?2:1);
  const siteAnswer=findSiteAnswer(latest);
  if(siteAnswer&&!requestsMeeting(latest))return {
    ...base,reply:siteAnswer.answer,contextOffering:selected.length===1?selected[0].slug:'',
    specialist:selected[0]?specialistFor(selected[0].family):'consultant',
    nextStep:siteAnswer.id==='start'?'handoff':'question',
    suggestions:siteAnswer.id==='start'?[]:['Explore website design','Request a meeting'],
    sources:[{title:siteAnswer.sourceTitle,href:siteAnswer.href}],
  };
  if (requestsMeeting(latest)) {
    const explicit = requestedSpecialist(latest);
    return {
      ...base, offerings: selected, contextOffering:selected.length===1?selected[0].slug:'', specialist: explicit || (selected[0] ? specialistFor(selected[0].family) : 'consultant'),
      reply: !leadCapture
        ? 'Meeting requests are not connected yet. Please try again later.'
        : calendarConnected
        ? 'You can use the form below to choose an available time if your specialist has a connected calendar. Nothing is booked until you confirm and the booking succeeds.'
        : 'You can request a conversation with a specialist using the form below. Your preferred time is a request; no meeting or invitation is confirmed yet.',
      suggestions: ['Explore website design', 'Compare packages'], nextStep: 'meeting',
      sources: selected.length ? [{title: selected[0].title, href: selected[0].href}] : base.sources,
    };
  }
  if (!selected.length) {
    if(/\b(app|apps|application|applications)\b/i.test(latest)||/\b(?:appointment|meeting|booking)\b.*\b(?:platform|software|system)\b/i.test(latest))return {...base,reply:'Are you planning a web app, a mobile app, or both?',suggestions:['A web app','A mobile app','Both web and mobile']};
    if(/\b(video|videos|animation)\b/i.test(latest))return {...base,reply:'What kind of video are you planning: an explainer, a 3D product animation, or something else?',suggestions:['An explainer video','A 3D product animation','Motion graphics']};
    if(/^\s*(?:hi|hello|hey|good\s+(?:morning|afternoon|evening))[\s!.]*$/i.test(latest))return base;
    if(leadCapture)return {...base,reply:'That may need a closer look. You can request a discussion with a consultant and share your details in the form.',nextStep:'meeting',suggestions:[]};
    return base;
  }
  const item = selected[0];
  return {
    mode: 'guide', offerings: selected, contextOffering:selected.length===1?item.slug:'', specialist: specialistFor(item.family), nextStep: 'packages',
    reply: selected.length>1
      ? `Here are published options for ${selected.map(option=>option.title).join(' and ')}. Compare the price, scope, timing and exclusions below. What are you hoping to achieve?`
      : `Here is a published option for ${item.title}. Compare the price, scope, timing and exclusions below. What are you hoping to achieve?`,
    suggestions: ['Compare packages', 'Request a meeting'],
    sources: selected.map(option=>({title:option.title,href:option.href})),
  };
}
