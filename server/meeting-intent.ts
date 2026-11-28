import type { Specialist } from '../shared/assistant';

// Keep a clear request for a person when a model concentrates on package cards.
// Match the visitor's latest message only; a previous suggestion is not consent.
export function requestsMeeting(text:string):boolean {
  const declined=/\b(?:no|not|never|without|don't|do not|dont)\s+(?:(?:want|need|require|book|schedule|arrange|request|have)\s+)?(?:an?\s+|the\s+|to\s+)?(?:meeting|appointment|consultation|call)\b/i;
  if(declined.test(text)) return false;
  // A request to build appointment-booking software is a service topic, not
  // permission to open a meeting handoff. Match a direct request for a person.
  return /\b(?:book|schedule|arrange|request|set up|have|want|need|like|interested in|looking for)\s+(?:to\s+have\s+|to\s+schedule\s+|an?\s+|the\s+)?(?:meeting|appointment|consultation|call)\b(?!\s+(?:booking|scheduling|software|app|application|platform|system|feature|center|centre|bot|automation|routing)\b)|\b(?:request|arrange|schedule)\s+(?:a\s+)?(?:discussion|conversation)\b|\b(?:meet|speak|talk|chat)\s+(?:(?:to|with)\s+)?(?:an?\s+|the\s+|your\s+)?(?:developer|designer|specialist|consultant|salesperson|sales\s+representative|team|human|person|someone)\b|^\s*(?:a\s+)?(?:meeting|appointment|consultation|call)(?:\s+(?:availability|times|with\s+(?:a\s+)?(?:specialist|developer|designer)))?[\s?.!]*$/i.test(text);
}

export function requestedSpecialist(text:string):Specialist|undefined {
  if(/\bdesigner\b/i.test(text)) return 'designer';
  if(/\bdeveloper\b/i.test(text)) return 'developer';
  if(/\bmarketing\s+specialist\b/i.test(text)) return 'marketing';
  if(/\banimation\s+specialist\b/i.test(text)) return 'animation';
  if(/\bai\s+specialist\b/i.test(text)) return 'ai';
  return undefined;
}
