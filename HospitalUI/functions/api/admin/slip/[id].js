// GET /api/admin/slip/:id — the uploaded payment slip for one booking.
import { json, adminAuthError, isBookingId, getSlip } from '../../../../server/booking-lib.js';

export async function onRequestGet({ request, env, params }) {
  const denied = await adminAuthError(request, env);
  if (denied) return denied;
  if (!isBookingId(params.id)) return json({ error: 'Booking not found.' }, 404);

  const slip = await getSlip(env.BOOKINGS, params.id);
  if (!slip) return json({ error: 'Slip not found.' }, 404);

  return new Response(slip.bytes, {
    headers: {
      'content-type': slip.type,
      'cache-control': 'private, no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}
