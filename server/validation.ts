import type { ChatTurn, LeadInput, Specialist } from '../shared/assistant';
import { pages } from '../src/routes';
import { catalogBySlug } from './catalog';

export class HttpError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}
export async function bodyJSON(request: Request, maxBytes = 24000): Promise<unknown> {
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) throw new HttpError(415, 'invalid_content_type', 'Please send a valid request.');
  const tooLarge = () => new HttpError(413, 'request_too_large', 'Please shorten your message.');
  if (Number(request.headers.get('Content-Length') || 0) > maxBytes) throw tooLarge();
  if (!request.body) throw new HttpError(400, 'invalid_json', 'Please send a valid request.');
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        throw tooLarge();
      }
      text += decoder.decode(value, {stream: true});
    }
    return JSON.parse(text + decoder.decode());
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, 'invalid_json', 'Please send a valid request.');
  } finally {
    reader.releaseLock();
  }
}

export function textField(value: unknown, name: string, min: number, max: number) {
  if (typeof value !== 'string' || value.trim().length < min || value.trim().length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) throw new HttpError(400, 'invalid_input', `Please check ${name}.`);
  return value.trim();
}
export function validTimezone(value: unknown) {
  const zone = textField(value, 'your time zone', 1, 80);
  try { new Intl.DateTimeFormat('en', {timeZone: zone}).format(); } catch { throw new HttpError(400, 'invalid_timezone', 'Choose a valid time zone.'); }
  return zone;
}
export function zonedTimestamp(local: string, zone: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return NaN;
  const fields=local.match(/\d+/g)!.map(Number);
  const desired=Date.UTC(fields[0],fields[1]-1,fields[2],fields[3],fields[4]);
  if (new Date(desired).toISOString().slice(0,16)!==local) return NaN;
  const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const shown=(timestamp:number)=>{
    const parts=Object.fromEntries(formatter.formatToParts(timestamp).map(part=>[part.type,part.value]));
    return Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day),Number(parts.hour),Number(parts.minute));
  };
  let guess=desired;
  for(let index=0;index<3;index++)guess+=desired-shown(guess);
  // Reject nonexistent local times at a daylight-saving transition.
  return shown(guess)===desired?guess:NaN;
}
function localAt(timestamp: number, zone: string) {
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(timestamp).map(part=>[part.type,part.value]));
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}
const sitePages=new Set(pages.map(page=>page.path));
function pageContext(value:unknown):string {
  if(typeof value!=='string'||!value.startsWith('/')||value.startsWith('//')||value.includes('\\'))return '/';
  try{
    const parsed=new URL(value.slice(0,4096),'https://nasyrtech.invalid');
    if(parsed.origin!=='https://nasyrtech.invalid')return '/';
    const path=parsed.pathname==='/'?'/':`${parsed.pathname.replace(/\/+$/,'')}/`;
    if(!sitePages.has(path))return '/';
    const services=parsed.searchParams.getAll('service');
    return services.length===1&&catalogBySlug.has(services[0])?`${path}?service=${encodeURIComponent(services[0])}`:path;
  }catch{return '/';}
}
export function validateChat(body: unknown): {messages: ChatTurn[]; page: string} {
  if (!body || typeof body !== 'object') throw new HttpError(400, 'invalid_input', 'Please enter a message.');
  const input = body as Record<string, unknown>;
  if (!Array.isArray(input.messages) || input.messages.length < 1 || input.messages.length > 16) throw new HttpError(400, 'invalid_input', 'Please start a new conversation.');
  const rawMessages = input.messages;
  const messages: ChatTurn[] = rawMessages.map((turn, index) => {
    if (!turn || typeof turn !== 'object' || !['user','assistant'].includes(turn.role) || (index === rawMessages.length - 1 && turn.role !== 'user')) throw new HttpError(400, 'invalid_input', 'Please enter a new message.');
    return {role: turn.role, content: textField(turn.content, 'your message', 1, turn.role === 'user' ? 1600 : 5000)};
  });
  if (messages.reduce((sum, item) => sum + item.content.length, 0) > 18000) throw new HttpError(400, 'conversation_limit', 'This conversation is full. Please start a new one.');
  const page = pageContext(input.page);
  return {messages, page};
}
export const specialists: Specialist[] = ['consultant','designer','developer','marketing','animation','ai'];
export function validateLead(body: unknown, now = Date.now()): LeadInput {
  if (!body || typeof body !== 'object') throw new HttpError(400, 'invalid_input', 'Please complete your project details.');
  const value = body as Record<string, unknown>;
  if (value.websiteTrap) throw new HttpError(400, 'invalid_input', 'Unable to accept this enquiry.');
  if (value.consent !== true) throw new HttpError(400, 'consent_required', 'Please agree to send your details for a project follow-up.');
  const email = textField(value.email, 'your email address', 5, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'invalid_email', 'Enter a valid email address.');
  const phone = textField(value.phone, 'your phone number', 7, 40);
  if (!/^\+?[\d\s().-]+$/.test(phone) || phone.replace(/\D/g, '').length < 7 || phone.replace(/\D/g, '').length > 15) throw new HttpError(400, 'invalid_phone', 'Enter a phone number including your country code.');
  const website = textField(value.website ?? '', 'your website address', 0, 300);
  if (website) { try { const url = new URL(website); if (!['https:','http:'].includes(url.protocol) || url.username || url.password) throw 0; } catch { throw new HttpError(400, 'invalid_website', 'Use a complete website address, such as https://example.com.'); } }
  const offering = textField(value.offering ?? '', 'your service', 0, 80);
  if (offering && !catalogBySlug.has(offering)) throw new HttpError(400, 'invalid_service', 'Choose one of our listed services.');
  const plan = textField(value.plan ?? '', 'your package', 0, 30);
  if (plan && !catalogBySlug.get(offering)?.plans.some(item => item.name === plan)) throw new HttpError(400, 'invalid_plan', 'Choose a package for the selected service.');
  const preferredTime = textField(value.preferredTime ?? '', 'your preferred meeting time', 0, 40);
  const timezone=validTimezone(value.timezone);
  let preferredInstant:number|null=null;
  if(value.preferredInstant!==undefined&&value.preferredInstant!==null){
    if(!preferredTime||typeof value.preferredInstant!=='number'||!Number.isSafeInteger(value.preferredInstant)||value.preferredInstant%60000!==0
      ||Math.abs(value.preferredInstant)>8.64e15||localAt(value.preferredInstant,timezone)!==preferredTime)
      throw new HttpError(400,'invalid_time','Choose an available time in your time zone.');
    preferredInstant=value.preferredInstant;
  }
  if ((value.calendarConsent!==undefined && typeof value.calendarConsent!=='boolean')
    || (value.emailConsent!==undefined && typeof value.emailConsent!=='boolean')
    || (value.teamEmailConsent!==undefined && typeof value.teamEmailConsent!=='boolean')) throw new HttpError(400,'invalid_input','Please check your enquiry permissions.');
  const calendarConsent=value.calendarConsent===true, emailConsent=value.emailConsent===true;
  if ((preferredInstant!==null)!==calendarConsent)
    throw new HttpError(400,'consent_required','Please confirm the calendar and notification permissions for your selected time.');
  const meetingAt=preferredTime?(preferredInstant??zonedTimestamp(preferredTime,timezone)):NaN;
  if (preferredTime && (!Number.isFinite(meetingAt) || meetingAt <= now || meetingAt > now + 366 * 86400000)) throw new HttpError(400, 'invalid_time', 'Choose a future meeting preference within the next year.');
  const specialist = textField(value.specialist, 'your specialist', 1, 30) as Specialist;
  if (!specialists.includes(specialist)) throw new HttpError(400, 'invalid_specialist', 'Choose the person you would like to speak with.');
  const idempotencyKey = textField(value.idempotencyKey, 'your request reference', 36, 36);
  if (!/^[a-f0-9-]{36}$/i.test(idempotencyKey)) throw new HttpError(400, 'invalid_input', 'Please retry your request.');
  return {
    firstName: textField(value.firstName, 'your first name', 1, 80), lastName: textField(value.lastName, 'your last name', 1, 80),
    email, phone, website, offering, plan, specialist, preferredTime, idempotencyKey,
    company: textField(value.company ?? '', 'your company', 0, 140), brief: textField(value.brief, 'your project brief', 12, 2500),
    timezone, consent: true, teamEmailConsent:value.teamEmailConsent===true, calendarConsent, emailConsent, websiteTrap: '', preferredInstant,
  };
}
