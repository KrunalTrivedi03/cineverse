# Customer parity audit and implementation order

| Web surface | Mobile baseline | Work |
| --- | --- | --- |
| Home, global search, movies, events, artists, tours, web shows, Play, offers | Browsing and details implemented | Match advanced search, categories, sorting, media and location behavior |
| Email account, verification, Google OAuth, settings, dashboard | Email, OTP and basic settings implemented | Secure Google session exchange, refresh, profile avatar, dashboard, membership and QuickPay |
| Movie and event booking, seated and general admission | Availability and selection previews | Inventory holds, server quotes and coupons, native Razorpay, verified confirmation and recovery |
| Play date, court and slots | Availability only | Slot selection, holds, native checkout and cancellation |
| History, ticket summaries, email and sharing | Read-only booking and transaction lists | Ticket detail, QR, export/share, supported cancellation and refund, history management |
| About and contact | Contact form implemented | About and complete support navigation |

1. Bind payments to the authenticated account and the exact backend order. Validate webhook signatures against raw bytes and coordinate callbacks with webhooks.
2. Wire native inventory selection, server pricing, and payment confirmation for movie, event, and Play bookings. Keep ambiguous verification separate from checkout retries.
3. Add native account linking, refresh and revocation, plus ticket and account management.
4. Reconcile remaining discovery and profile behavior. Verify supported device sizes and run payment, OAuth and ticket scenarios on a development build connected to a staging backend.

## Current verification status

- Native checkout now supports movie seats, seated events, general-admission ticket quantities and Play slots. Server quotes support movie and event offers. A provider callback is not treated as confirmation until the backend verifies capture.
- Payment verification binds the account, booking, order, provider amount and currency. Verified callbacks and signed webhooks share transactional stock/ledger finalization. Identical mobile order retries use a database-backed request guard. Distinct overlapping carts and late captures require a contention and reconciliation test before release.
- Google login, account linking, mobile refresh and revocation, profile photos, booking QR tickets, PDF sharing, history actions, and Play cancellation are wired. Expo Go uses email login and read-only discovery, while native payment and Google flows require a signed build.
- The web wallet top-up endpoint credits a balance without payment verification, and web rewards use hardcoded progress. Those behaviors have not been copied. Secure provider-backed wallet funding, saved-card tokenization, and a real rewards data source remain separate gaps.
- Remaining parity checks include advanced discovery filters, native-device rendering, real OAuth and Razorpay test-mode transactions, webhook recovery, refund and ticket testing, and migration of the confirmed-seat indexes on staging.

## NOW integration brief

The native client uses the Express routes mounted in `backend/server.js`. Some draft paths differ from the implementation.

| Feature | Existing contract used by mobile |
| --- | --- |
| Home and profile | Released movies from `GET /api/movies?status=released`, profile from `GET /api/users/me` |
| Discovery | `GET /api/search` with `scope`, `location` and `sort`. City lookup uses `GET /api/cities` |
| Movie availability | `GET /api/shows/city/:cityId/movie/:movieId` or `GET /api/shows/movie/:movieId`, then `/api/seats/layout/:showId/:slotId` |
| Event and Play availability | `/api/event-schedules/event/:eventId`, `/api/event-seats/layout/:scheduleId/:slotId` or `/api/event-seats/availability/:scheduleId/:slotId`, and `/api/play-slots/availability/:venueId/:date` |
| Orders | Existing `/api/payment`, `/api/event-payment` and `/api/play-payment` create-order and verify routes. The native order guard identifies retries by account and selection |
| Offers | `POST /api/offers/validate` for movie and event bookings. The current Play order contract does not consume an offer ID |
| Tickets | The three account booking feeds under `/api/users/me` and `GET /api/tickets/:kind/:id`. Transaction removal uses `DELETE /api/quickpay/transactions/:id` |
| Session | Existing mobile login, Google ID token exchange, refresh, and logout under `/api/auth/mobile` |

The release still needs authenticated testing on signed Android and iOS builds against a staging deployment. Include two-client inventory contention, lock expiry during checkout, declined and cancelled Razorpay payments, late capture, reminders, and ticket rendering after a show is removed.

Location uses the native GPS and reverse-geocoding service plus manual city selection. The public catalogue has no featured flag, showtime format or fullness field, venue rating, or series watchlist contract. The movie and event booking feeds expose confirmed records, so the Cancelled tab can only show cancelled records returned by the server. Reminders are scheduled from the Notifications screen after the user grants permission.
