import { studioContact } from './studio-locations';

export const teamEmailConsentVersion = '2026-12-03';
export const teamEmailConsentLabel = `I agree to email my name, phone number, email address and enquiry to the NasyrTech team at ${studioContact.email} for follow-up.`;
export const receiptLabel = 'Email me a confirmation of my enquiry (optional).';

export function readEnquiryConsent(form: FormData) {
  return {
    consent: form.has('consent'),
    teamEmailConsent: form.get('consent') === teamEmailConsentVersion,
  };
}
