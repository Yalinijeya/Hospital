// POST /api/bookings — create a booking (multipart form with the bank slip). Status starts as "pending"
// until staff check the slip on the admin page. Saved as JSON in Cloudflare KV.
import {
  json, dateProblem, normalizePhone, detectSlipType, bankDetails, getDayIndex, saveDayIndex,
  saveBooking, saveSlip, isActive, DAILY_LIMIT, MAX_SLIP_BYTES,
} from '../../server/booking-lib.js';

export async function onRequestPost({ request, env }) {
  const kv = env.BOOKINGS;
  if (!kv || !bankDetails(env)) return json({ error: 'Online booking is not set up yet.' }, 503);

  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ error: 'Invalid form submission.' }, 400);
  }

  const name = String(form.get('name') || '').trim().replace(/\s+/g, ' ');
  const phone = normalizePhone(form.get('phone'));
  const date = String(form.get('date') || '');
  const ageText = String(form.get('age') || '').trim();
  const reason = String(form.get('reason') || '').trim().slice(0, 500);
  const slip = form.get('slip');

  if (name.length < 2 || name.length > 100) return json({ error: 'Please enter the patient name.' }, 400);
  if (!phone) return json({ error: 'Please enter a valid phone number, e.g. 0771234567.' }, 400);
  let age = null;
  if (ageText) {
    age = Number(ageText);
    if (!Number.isInteger(age) || age < 0 || age > 120) return json({ error: 'Please enter a valid age.' }, 400);
  }
  const problem = dateProblem(date);
  if (problem) return json({ error: problem }, 400);

  if (!slip || typeof slip === 'string' || slip.size === 0) {
    return json({ error: 'Please upload your payment slip.' }, 400);
  }
  if (slip.size > MAX_SLIP_BYTES) {
    return json({ error: 'The slip file is too large. Please upload a photo or PDF under 1.5 MB.' }, 400);
  }
  const bytes = await slip.arrayBuffer();
  const slipType = detectSlipType(bytes);
  if (!slipType) return json({ error: 'The slip must be a photo (JPG, PNG, WEBP) or a PDF.' }, 400);

  const index = await getDayIndex(kv, date);
  const active = index.filter((e) => isActive(e.status));
  const existing = active.find((e) => e.phone === phone);
  if (existing) {
    return json({ error: `This phone number already has queue number ${existing.token} on that date.` }, 409);
  }

  const taken = new Set(active.map((e) => e.token));
  let token = 0;
  for (let n = 1; n <= DAILY_LIMIT; n++) {
    if (!taken.has(n)) { token = n; break; }
  }
  if (!token) return json({ error: 'Sorry, this date is fully booked. Please choose another day.' }, 409);

  const booking = {
    id: crypto.randomUUID(),
    visit_date: date,
    token,
    patient_name: name,
    phone,
    age,
    reason: reason || null,
    slip_type: slipType,
    status: 'pending',
    created_at: new Date().toISOString(),
  };

  // Slip and booking record first, so a booking is never listed without its data.
  await saveSlip(kv, booking.id, date, bytes, slipType);
  await saveBooking(kv, booking);
  index.push({ id: booking.id, token, phone, status: 'pending' });
  await saveDayIndex(kv, date, index);

  return json({ reference: booking.id.slice(0, 8).toUpperCase(), date, token, status: 'pending' }, 201);
}
