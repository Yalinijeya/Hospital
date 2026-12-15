// Shared logic for the appointment-booking API (Cloudflare Pages Functions).
// Bookings are stored as JSON in a Cloudflare KV namespace bound as `BOOKINGS`. See BOOKING-SETUP.md.

export const DAILY_LIMIT = 15;            // maximum patients (queue numbers) per day
export const BOOKING_FEE_LKR = 300;
export const MAX_DAYS_AHEAD = 30;         // how far ahead patients can book
export const SAME_DAY_CUTOFF_MINUTES = 17 * 60 + 30; // same-day booking closes at 5:30 PM
export const MAX_SLIP_BYTES = 1_500_000;  // keeps uploads quick on mobile data
export const STATUSES = ['pending', 'confirmed', 'rejected', 'cancelled'];

const LK_OFFSET_MS = 5.5 * 60 * 60 * 1000; // Sri Lanka is UTC+5:30, no daylight saving

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export function lankaNow() {
  const d = new Date(Date.now() + LK_OFFSET_MS);
  return { date: d.toISOString().slice(0, 10), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

export function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function isValidDateStr(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

const isFriday = (dateStr) => new Date(dateStr + 'T00:00:00Z').getUTCDay() === 5;

/** Returns null when the date can be booked, otherwise a message for the patient. */
export function dateProblem(dateStr) {
  if (!isValidDateStr(dateStr)) return 'Please choose a valid date.';
  const now = lankaNow();
  if (dateStr < now.date) return 'This date has already passed.';
  if (dateStr > addDays(now.date, MAX_DAYS_AHEAD)) return `Bookings open only ${MAX_DAYS_AHEAD} days ahead.`;
  if (isFriday(dateStr)) return 'The hospital is closed on Fridays.';
  if (dateStr === now.date && now.minutes >= SAME_DAY_CUTOFF_MINUTES) return 'Booking for today has closed.';
  return null;
}

/** Accepts 0771234567, +94771234567, 94771234567 (spaces/dashes allowed); returns 0771234567 or null. */
export function normalizePhone(raw) {
  const s = String(raw || '').replace(/[\s\-()]/g, '');
  if (/^0\d{9}$/.test(s)) return s;
  if (/^\+94\d{9}$/.test(s)) return '0' + s.slice(3);
  if (/^94\d{9}$/.test(s)) return '0' + s.slice(2);
  return null;
}

/** Identify the slip file from its first bytes, never trusting the browser-supplied type. */
export function detectSlipType(bytes) {
  const b = new Uint8Array(bytes.slice(0, 12));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  const ascii = String.fromCharCode(...b);
  if (ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP') return 'image/webp';
  if (ascii.startsWith('%PDF')) return 'application/pdf';
  return null;
}

// Account patients pay the booking fee into. Can be overridden with Cloudflare variables
// BANK_NAME, BANK_BRANCH, BANK_ACCOUNT_NAME, BANK_ACCOUNT_NUMBER without changing code.
const DEFAULT_BANK = {
  bankName: 'Bank of Ceylon (BOC)',
  branch: '',
  accountName: 'T. Sarmilan',
  accountNumber: '7578970',
};

export function bankDetails(env) {
  const bank = {
    bankName: env.BANK_NAME || DEFAULT_BANK.bankName,
    accountName: env.BANK_ACCOUNT_NAME || DEFAULT_BANK.accountName,
    accountNumber: env.BANK_ACCOUNT_NUMBER || DEFAULT_BANK.accountNumber,
    branch: env.BANK_BRANCH || DEFAULT_BANK.branch,
  };
  return bank.bankName && bank.accountName && bank.accountNumber ? bank : null;
}

// ---------------------------------------------------------------------------
// Storage: Cloudflare KV, everything saved as JSON.
//   booking:<date>:<id>  full booking record (JSON)          – the source of truth
//   slip:<id>            the uploaded slip file (bytes)       – metadata { type }
//   day:<date>           JSON list [{id, token, phone, status}] – used for queue numbers and counts
// All keys delete themselves RETENTION_DAYS after the visit date.
// ---------------------------------------------------------------------------
export const RETENTION_DAYS = 90;
export const isActive = (status) => status === 'pending' || status === 'confirmed';
export const isBookingId = (id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(String(id));

const expiryFor = (date) => Math.floor(new Date(addDays(date, RETENTION_DAYS) + 'T00:00:00Z').getTime() / 1000);

export async function getDayIndex(kv, date) {
  return (await kv.get(`day:${date}`, 'json')) || [];
}

export async function saveDayIndex(kv, date, index) {
  await kv.put(`day:${date}`, JSON.stringify(index), { expiration: expiryFor(date) });
}

/** Looks up a booking. If the date is missing or wrong, finds it by its id alone. */
export async function getBooking(kv, date, id) {
  if (isValidDateStr(date)) {
    const booking = await kv.get(`booking:${date}:${id}`, 'json');
    if (booking) return booking;
  }
  const keys = await listBookingKeys(kv, 'booking:');
  const key = keys.find((k) => k.name.endsWith(':' + id));
  return key ? kv.get(key.name, 'json') : null;
}

export async function saveBooking(kv, booking) {
  await kv.put(`booking:${booking.visit_date}:${booking.id}`, JSON.stringify(booking), {
    expiration: expiryFor(booking.visit_date),
    metadata: { status: booking.status },
  });
}

export async function saveSlip(kv, id, date, bytes, type) {
  await kv.put(`slip:${id}`, bytes, { expiration: expiryFor(date), metadata: { type } });
}

export async function getSlip(kv, id) {
  const { value, metadata } = await kv.getWithMetadata(`slip:${id}`, { type: 'arrayBuffer' });
  return value ? { bytes: value, type: (metadata && metadata.type) || 'application/octet-stream' } : null;
}

/** All booking keys under a prefix (follows KV paging). Each key carries { status } metadata. */
export async function listBookingKeys(kv, prefix) {
  const keys = [];
  let cursor;
  do {
    const page = await kv.list({ prefix, cursor });
    keys.push(...page.keys);
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return keys;
}

export const sortBookings = (list) =>
  list.sort((a, b) => a.visit_date.localeCompare(b.visit_date) ||
    (isActive(a.status) ? 0 : 1) - (isActive(b.status) ? 0 : 1) || a.token - b.token);

async function sha256(text) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

/** Returns a Response to send back when the request is not authorised, or null when it is. */
export async function adminAuthError(request, env) {
  if (!env.BOOKINGS) return json({ error: 'Booking storage is not connected (KV binding "BOOKINGS").' }, 503);
  if (!env.ADMIN_PASSWORD) return json({ error: 'ADMIN_PASSWORD is not set in Cloudflare.' }, 503);
  const header = request.headers.get('authorization') || '';
  const given = header.startsWith('Bearer ') ? header.slice(7) : '';
  const [a, b] = await Promise.all([sha256(given), sha256(env.ADMIN_PASSWORD)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  if (diff !== 0) {
    await new Promise((r) => setTimeout(r, 600)); // slow down password guessing
    return json({ error: 'Wrong password.' }, 401);
  }
  return null;
}
