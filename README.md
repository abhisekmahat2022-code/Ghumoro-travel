# Ghumoro V3 — Admin + Booking + Payment Integration Starter

## Included
- `public/index.html`: Nepali/English public travel site; WhatsApp request flow.
- `public/admin-demo.html`: visual admin dashboard demo with status filters and CSV export. The public form saves demo requests to the same browser's localStorage, so preview both pages from the same origin/browser to see the demo workflow.
- `server/server.js`: Express API starter with validation, rate limiting, secure headers and payment integration TODOs.
- `database/schema.sql`: PostgreSQL schema for bookings and payment transactions.

## Critical limitations
This is a development starter, not a production-ready booking/payment service.
The admin demo uses browser localStorage and has NO authentication. Do not use it for real customer data.
The public website currently opens WhatsApp; it does not submit to the API yet.
The payment endpoints deliberately return HTTP 501 until merchant credentials and current provider-specific adapters are implemented.
Do not mark a booking PAID based on a browser redirect, screenshot, or client-side claim.

## Preview
Open `public/index.html` and `public/admin-demo.html` locally in a browser.
The admin demo is isolated and will not automatically receive WhatsApp bookings.

## Backend setup (developer needed for production)
Requirements: Node.js 20+, PostgreSQL.
1. Create a PostgreSQL database and run `database/schema.sql`.
2. In `server/`, create package.json with `"type":"module"` and install:
   `npm install express helmet cors express-rate-limit dotenv zod pg`
3. Configure server environment variables:
   - `DATABASE_URL` (private PostgreSQL connection string)
   - `DATABASE_SSL=true` when required by your host
   - `ALLOWED_ORIGIN=https://ghumoro.com.np`
   - `PORT=3000`
4. Add real admin authentication (secure, HTTP-only, SameSite cookies; password hashing with Argon2id/bcrypt; CSRF protection; MFA recommended), role checks, audit logs and password reset.
5. Connect public booking form to `POST /api/bookings`.
6. Admin must use authenticated endpoints to view/update bookings and set the final server-side approved price.
7. Implement provider adapters using the exact current eSewa/Khalti merchant docs and credentials. Keep secrets only in server environment variables/secret manager.
8. Verify payment server-to-server with the provider. Check amount, currency, booking ID, provider reference, transaction status and duplicate/idempotency. Update payment status in a database transaction only after verified success.
9. Test sandbox payments, failure, duplicate callbacks, amount mismatch, cancellation/refund and webhook/return replay before production.

## Payment architecture
Customer -> Ghumoro API -> booking record (NEW) -> owner confirms availability and price -> booking CONFIRMED with approved amount -> server creates provider payment session -> customer pays on eSewa/Khalti -> provider server-side status lookup/callback verification -> database records PAID -> confirmation/receipt.
The customer's browser return URL is for display only, never the source of truth.

## Before launch
- Replace sample trip prices and descriptions with your actual approved offers.
- Confirm legal company name, registered address, PAN/VAT and merchant settlement bank details.
- Obtain eSewa and Khalti merchant approval and production credentials.
- Add privacy policy, terms, cancellation/refund policy, contact details and company registration details.
- Add backups, monitoring, HTTPS, security updates and a tested restore procedure.
