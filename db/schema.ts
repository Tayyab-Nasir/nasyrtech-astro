import { sql } from 'drizzle-orm';
import { sqliteTable, text, integer, check, index, primaryKey, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { campaignSources } from '../shared/workflow-campaign';
import { analyticsChannels, analyticsEvents } from '../shared/site-analytics';

export const siteDailyCounts = sqliteTable('site_daily_counts', {
  day: text('day').notNull(),
  page: text('page').notNull(),
  event: text('event', {enum: analyticsEvents}).notNull(),
  channel: text('channel', {enum: analyticsChannels}).notNull(),
  total: integer('total').notNull(),
}, table => [
  primaryKey({columns: [table.day, table.page, table.event, table.channel]}),
  check('site_daily_counts_positive', sql`${table.total} > 0`),
]);

export const assistantSessions = sqliteTable('assistant_sessions', {
  tokenHash: text('token_hash').primaryKey(),
  csrf: text('csrf').notNull(),
  expiresAt: integer('expires_at').notNull(),
  lockedUntil: integer('locked_until').notNull().default(0),
}, table => [index('assistant_sessions_expiry').on(table.expiresAt)]);

export const assistantLimits = sqliteTable('assistant_limits', {
  key: text('key').primaryKey(),
  count: integer('count').notNull(),
  expiresAt: integer('expires_at').notNull(),
}, table => [index('assistant_limits_expiry').on(table.expiresAt)]);

export const assistantLeads = sqliteTable('assistant_leads', {
  id: text('id').primaryKey(),
  sessionHash: text('session_hash').notNull(),
  idempotencyKey: text('idempotency_key').notNull(),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  company: text('company').notNull().default(''),
  website: text('website').notNull().default(''),
  offering: text('offering').notNull(),
  plan: text('plan').notNull().default(''),
  specialist: text('specialist').notNull(),
  brief: text('brief').notNull(),
  timezone: text('timezone').notNull(),
  preferredTime: text('preferred_time').notNull().default(''),
  preferredAt: integer('preferred_at'),
  status: text('status').notNull(),
  consentVersion: text('consent_version').notNull(),
  calendarConsent: integer('calendar_consent').notNull().default(0),
  emailConsent: integer('email_consent').notNull().default(0),
  createdAt: integer('created_at').notNull(),
  expiresAt: integer('expires_at').notNull(),
}, table => [uniqueIndex('assistant_lead_request').on(table.sessionHash, table.idempotencyKey), index('assistant_leads_expiry').on(table.expiresAt), index('assistant_leads_created').on(table.createdAt,table.id)]);

export const assistantLeadReviews = sqliteTable('assistant_lead_reviews', {
  leadId: text('lead_id').primaryKey().references(() => assistantLeads.id, { onDelete: 'cascade' }),
  marketSlug: text('market_slug').notNull(),
  receivedAt: integer('received_at').notNull(),
  qualification: text('qualification', { enum: ['unreviewed', 'qualified', 'excluded'] }).notNull(),
  serviceFamilies: text('service_families', { mode: 'json' }).$type<string[]>().notNull().default(sql`'[]'`),
  offeringSlug: text('offering_slug'),
  campaignSource: text('campaign_source', { enum: campaignSources }),
}, table => [
  index('assistant_lead_reviews_received').on(table.receivedAt, table.marketSlug),
  check('assistant_lead_reviews_outcome', sql`${table.qualification} IN ('unreviewed', 'qualified', 'excluded')`),
  check('assistant_lead_reviews_campaign_source', sql`${table.campaignSource} IN ('linkedin', 'facebook', 'instagram', 'threads', 'youtube', 'reddit', 'quora', 'stackoverflow')`),
]);

// Booking records contain no visitor contact information. Uncertain external
// writes remain reserved until reconciliation, even if the original hold ages.
export const assistantBookings = sqliteTable('assistant_bookings', {
  id: text('id').primaryKey(),
  sessionHash: text('session_hash').notNull(),
  calendarKey: text('calendar_key').notNull(),
  startAt: integer('start_at').notNull(),
  endAt: integer('end_at').notNull(),
  state: text('state').notNull(),
  holdUntil: integer('hold_until').notNull(),
  conference: text('conference').notNull().default(''),
  meetUrl: text('meet_url').notNull().default(''),
  notifications: text('notifications').notNull().default(''),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
}, table => [index('assistant_bookings_availability').on(table.calendarKey, table.startAt, table.endAt, table.state), index('assistant_bookings_session').on(table.sessionHash, table.createdAt)]);

// Delivery records keep status and provider references only; recipient details
// remain in the consented enquiry and are not duplicated into the queue.
export const assistantNotifications = sqliteTable('assistant_notifications', {
  id: text('id').primaryKey(),
  bookingId: text('booking_id').notNull(),
  recipientRole: text('recipient_role').notNull(),
  kind: text('kind').notNull().default('meeting'),
  state: text('state').notNull(),
  providerReference: text('provider_reference').notNull().default(''),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
}, table => [uniqueIndex('assistant_notification_target').on(table.bookingId, table.recipientRole), index('assistant_notification_review').on(table.state, table.updatedAt)]);
