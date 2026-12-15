// GET /api/availability — open dates with remaining queue numbers, plus fee and bank details.
import {
  json, lankaNow, addDays, dateProblem, getDayIndex, isActive, bankDetails,
  DAILY_LIMIT, BOOKING_FEE_LKR, MAX_DAYS_AHEAD,
} from '../../server/booking-lib.js';

export async function onRequestGet({ env }) {
  const bank = bankDetails(env);
  if (!env.BOOKINGS || !bank) {
    return json({ error: 'Online booking is not set up yet.' }, 503);
  }

  const today = lankaNow().date;
  const openDates = [];
  for (let i = 0; i <= MAX_DAYS_AHEAD; i++) {
    const date = addDays(today, i);
    if (!dateProblem(date)) openDates.push(date);
  }
  const indexes = await Promise.all(openDates.map((date) => getDayIndex(env.BOOKINGS, date)));
  const days = openDates.map((date, i) => ({
    date,
    remaining: Math.max(0, DAILY_LIMIT - indexes[i].filter((e) => isActive(e.status)).length),
  }));
  return json({ fee: BOOKING_FEE_LKR, dailyLimit: DAILY_LIMIT, bank, days });
}
