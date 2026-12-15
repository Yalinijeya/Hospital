// POST /api/admin/status/:id  body: {"date": "YYYY-MM-DD", "status": "confirmed" | "rejected" | "pending" | "cancelled"}
import {
  json, adminAuthError, isBookingId, isActive, getBooking, saveBooking,
  getDayIndex, saveDayIndex, STATUSES,
} from '../../../../server/booking-lib.js';

export async function onRequestPost({ request, env, params }) {
  const denied = await adminAuthError(request, env);
  if (denied) return denied;

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid request.' }, 400);
  }
  const status = body && body.status;
  const date = body && body.date;
  if (!STATUSES.includes(status)) return json({ error: 'Invalid status.' }, 400);
  if (!isBookingId(params.id)) return json({ error: 'Booking not found.' }, 404);

  const kv = env.BOOKINGS;
  const booking = await getBooking(kv, date, params.id);
  if (!booking) return json({ error: 'Booking not found.' }, 404);

  const index = await getDayIndex(kv, booking.visit_date);
  if (isActive(status) && !isActive(booking.status)) {
    const clash = index.some((e) => e.id !== booking.id && isActive(e.status) && e.token === booking.token);
    if (clash) {
      return json({ error: 'That queue number has been given to another patient, so this booking cannot be restored.' }, 409);
    }
  }

  booking.status = status;
  await saveBooking(kv, booking);

  const entry = index.find((e) => e.id === booking.id);
  if (entry) entry.status = status;
  else index.push({ id: booking.id, token: booking.token, phone: booking.phone, status });
  await saveDayIndex(kv, booking.visit_date, index);

  return json({ ok: true, status });
}
