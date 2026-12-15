// GET /api/admin/bookings?date=YYYY-MM-DD   — all bookings for one day
// GET /api/admin/bookings?pending=1          — all pending (slip not yet checked) from today onward
import {
  json, adminAuthError, isValidDateStr, lankaNow, listBookingKeys, sortBookings, DAILY_LIMIT,
} from '../../../server/booking-lib.js';

export async function onRequestGet({ request, env }) {
  const denied = await adminAuthError(request, env);
  if (denied) return denied;

  const kv = env.BOOKINGS;
  const url = new URL(request.url);
  const today = lankaNow().date;
  const pending = !!url.searchParams.get('pending');
  const date = url.searchParams.get('date') || today;
  if (!pending && !isValidDateStr(date)) return json({ error: 'Invalid date.' }, 400);

  let keys = await listBookingKeys(kv, pending ? 'booking:' : `booking:${date}:`);
  if (pending) {
    keys = keys.filter((k) => k.name.slice(8, 18) >= today && (!k.metadata || k.metadata.status === 'pending'));
  }
  const records = (await Promise.all(keys.map((k) => kv.get(k.name, 'json')))).filter(Boolean);
  const bookings = sortBookings(pending ? records.filter((b) => b.status === 'pending') : records);

  return json(pending ? { bookings } : { date, dailyLimit: DAILY_LIMIT, bookings });
}
