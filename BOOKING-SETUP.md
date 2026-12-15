# Online booking – Cloudflare setup

The booking feature has three parts:

- **Booking section** on the website. Patients pick a date, pay LKR 300 by bank transfer, and upload the slip.
- **`/admin` page.** Staff check slips and confirm or reject bookings.
- **Server code** in `functions/` and `server/`. Cloudflare Pages runs it automatically, and bookings are saved as JSON in Cloudflare KV.

The booking section shows *"Online booking is not available right now, please call"* until the steps below are done. Nothing breaks in the meantime.

## 1. Check the project type

Go to **Workers & Pages**, then open the project.

- It should say **Pages**. The `functions/` folder only works with Pages.
- If it says **Worker**, stop here. The setup is different.

## 2. Create the KV store

Bookings are saved as JSON records in Cloudflare KV.

1. Go to **Storage & Databases → Workers KV → Create instance**.
2. Name it `hospital-bookings` and click **Create**.

## 3. Connect the KV store to the website

1. Open your Pages project and go to **Settings → Bindings → Add → KV namespace**.
2. Set **Variable name** to `BOOKINGS`. It must be exactly this.
3. Set **KV namespace** to `hospital-bookings`, then click **Save**.

## 4. Add the admin password

In the Pages project, go to **Settings → Variables and Secrets → Add**, and add this for **Production**:

| Name | Type | Value |
|---|---|---|
| `ADMIN_PASSWORD` | **Secret** | a long password, 12+ characters, shared only with staff |

The bank details are built into the code: **Bank of Ceylon (BOC), T. Sarmilan, account 7578970**. To change them later without a code change, add any of these as Text variables. Each one replaces the built-in value.

| Name | Example |
|---|---|
| `BANK_NAME` | Bank of Ceylon (BOC) |
| `BANK_BRANCH` | Jaffna |
| `BANK_ACCOUNT_NAME` | T. Sarmilan |
| `BANK_ACCOUNT_NUMBER` | 7578970 |

## 5. Redeploy

Go to **Deployments**, open the latest deployment, and choose **Retry deployment**. You can also just push a new commit. New settings only take effect after a deploy.

## 6. Test

1. Open the website, go to **Book Appointment**, pick a date, and upload any photo as the slip.
2. Open `https://sellappasiddhaayurvedichospital.org.lk/admin` and log in with `ADMIN_PASSWORD`.
3. The test booking should appear under **Slips to check**. Reject it so its queue number is freed.

## How it works

- **Daily limit:** 15 patients per day. Fridays are closed, and patients can book up to 30 days ahead.
- **Same-day bookings** close at 5:30 PM, Sri Lanka time.
  - These rules are set at the top of `server/booking-lib.js`.
- **Queue numbers:** each booking gets the lowest free number for that day.
- **Rejecting a booking** frees its queue number for the next patient.
- **Status:** every booking starts as **pending**. Staff open the slip, check that the money arrived in the bank account, then press **Confirm** or **Reject**. Each booking has Call and WhatsApp links for contacting the patient.
- **Slip files:** phone photos are shrunk in the browser before upload. Only JPG, PNG, WEBP or PDF up to 1.5 MB are accepted.
- **Holidays:** there's no closed-dates setting yet. If the clinic closes on a day that already has bookings, call those patients and reject their bookings.

## Storage details

| KV key | What it holds |
|---|---|
| `booking:<date>:<id>` | one booking as JSON: name, phone, age, reason, queue number, status, time |
| `slip:<id>` | the uploaded slip file |
| `day:<date>` | a JSON list of that day's queue numbers, used to count places and give the next number |

- **Automatic deletion:** every record deletes itself **90 days after the visit date**, so old patient data and slips don't pile up. Change `RETENTION_DAYS` in `server/booking-lib.js` to keep them longer.
- **Viewing records:** go to **Workers KV → hospital-bookings → KV Pairs** in Cloudflare.
- **Free plan limits:** about 1,000 saves a day, enough for roughly 300 bookings a day. Each booking uses 3 saves and each confirm or reject uses 2.
- **Duplicate queue numbers:** KV doesn't lock records the way a database does. If two patients press Book at the very same second for the same day, they could get the same queue number. The admin page flags this in red, so staff can call one of them. At 15 patients a day this is very unlikely.

## Testing locally (optional)

```
npm run build
npx wrangler pages dev ../HospitalAPI/wwwroot --kv BOOKINGS --binding ADMIN_PASSWORD=test-password-123
```

Then open http://localhost:8788.
