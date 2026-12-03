export type Specialist = 'consultant' | 'designer' | 'developer' | 'marketing' | 'animation' | 'ai';
export type ChatTurn = {role: 'user' | 'assistant'; content: string};
export type AssistantPlan = {
  name: string; price: number; currency: string; billing: string; summary: string;
  features: string[]; delivery: string; revisions: string; note: string;
};
export type AssistantOffering = {
  slug: string; title: string; family: string; description: string;
  href: string; pricingHref: string; plans: AssistantPlan[];
};
export type AssistantReply = {
  reply: string; offerings: AssistantOffering[]; suggestions: string[];
  nextStep: 'question' | 'packages' | 'meeting' | 'handoff'; specialist: Specialist;
  contextOffering?: string;
  sources: {title: string; href: string}[];
  mode: 'ai' | 'guide';
};
export type AssistantConfig = {
  csrf: string; aiAvailable: boolean; aiProvider: 'openrouter' | 'groq' | 'openai' | null; groqFallbackAvailable: boolean; leadCapture: boolean; calendarConnected: boolean;
  emailConnected: boolean; sessionExpiresAt: number;
  schedulingSpecialists: Specialist[];
  offerings: {slug: string; title: string; specialist: Specialist}[];
};
export type LeadInput = {
  firstName: string; lastName: string; email: string; phone: string; company: string;
  website: string; offering: string; plan: string; specialist: Specialist; brief: string;
  timezone: string; preferredTime: string; consent: boolean; calendarConsent:boolean; emailConsent:boolean; idempotencyKey: string;
  teamEmailConsent?: boolean;
  websiteTrap: string; preferredInstant?: number | null;
};
export type LeadReceipt = {reference: string; status: 'received' | 'meeting_requested'; message: string};
export type MeetingSlot = {start:number; end:number};
export type MeetingBookingView = {
  state:'held'|'submitting'|'confirmed'|'uncertain'|'rejected'|'unavailable'|'expired'|'cancelled'|'slot_unavailable'|'not_found';
  conference?:string; meetUrl?:string; notifications?:string;
};
