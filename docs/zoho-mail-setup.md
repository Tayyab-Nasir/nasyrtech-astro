# Zoho Mail integration: activation checklist

This adapter is prepared for an owner-authorized Zoho business mailbox. It is disabled by default and has not been validated against a real Zoho account. The current website keeps using its existing lead inbox until a release is deployed and a working provider is configured.

1. Finish the Zoho subscription, verify the domain, and create the intended business mailboxes. Point MX records only after the mailboxes exist. Use the Zoho Admin console's values for the selected data center; update the existing single SPF record to include each actual sender, then configure Zoho's DKIM and a staged DMARC policy.
2. Create an owner-controlled Zoho OAuth client with the minimum mail-send scope, `ZohoMail.messages.CREATE`. Follow Zoho's current authorization instructions to obtain a refresh token for the intended sending mailbox. Never paste credentials into chat, commit them, or include them in client-side assets.
3. In the deployment's server-only secret store, configure `ASSISTANT_ZOHO_REGION`, `ASSISTANT_ZOHO_CLIENT_ID`, `ASSISTANT_ZOHO_CLIENT_SECRET`, `ASSISTANT_ZOHO_REFRESH_TOKEN`, `ASSISTANT_ZOHO_ACCOUNT_ID`, `ASSISTANT_ZOHO_SENDER_ADDRESS`, and `ASSISTANT_ZOHO_OWNER_ADDRESS`. The account ID is the Zoho Mail account ID, not necessarily the organization or user ID. Use the region of the actual mailbox; the adapter allows US, EU, IN, AU, JP, CA and SA only.
4. Set `ASSISTANT_ZOHO_ENABLED=true` only after the other settings are in place. If Zoho is explicitly enabled but incomplete, the Worker deliberately does not fall back to Gmail. Revoke obsolete OAuth grants after a provider change.
5. Verify owner and visitor notifications with an explicitly approved test. A provider acceptance response is not proof of inbox delivery. Check the recipient inboxes and headers, SPF/DKIM/DMARC alignment, and failure behavior. Never replay a send with an uncertain outcome automatically.

The website's scheduling adapter remains Google Calendar/Meet. Zoho Mail alone does not establish a business calendar, create a Meet link, or confirm a booking. Connect an authorized business calendar separately and validate a real booking before presenting scheduling as active.

Local verification: `npm run build`, `npm run test:assistant`, and `node --experimental-transform-types --import ./tests/assistant/register-types.mjs scripts/verify-zoho-mail-workerd.mjs`. All provider responses in these tests are synthetic.
