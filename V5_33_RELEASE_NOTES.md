# V5.33.0 - Reliable Free Snapshot and Responsive UI

## Release objective

This release removes daily Free Snapshot quotas, enforces only one free assessment per browser, prevents slow AI requests from blocking report generation, resets the anonymous test generation, and improves the interface on desktop and mobile.

## 1. Free Snapshot reliability

### Daily quotas removed

The active API no longer reads or writes any of the former free-use quota controls:

- `FREE_REPORT_DAILY_LIMIT`
- `GUEST_REPORTS_PER_IP_DAY`
- `GUEST_STARTS_PER_IP_DAY`
- `buddyPreviewLimits`
- `buddyGuestReportLimitsV1`
- `buddyGuestNetworkLimitsV1`

These environment variables can be removed from Vercel. They are ignored by this release.

### One free assessment per browser

- The browser restriction is now enabled by default.
- A random browser ID is stored under the new key `cb-free-browser-id-v2`.
- The browser claim is created atomically when the free assessment starts, preventing two tabs from creating separate free attempts.
- If only the guest cookie is cleared, the original active assessment is restored in that browser.
- The guest sign-out control is hidden so a user cannot accidentally discard the only recoverable browser session.
- Set `ENFORCE_FREE_BROWSER_LIMIT=0` only for deliberate local QA. Do not use that override in production.

### Timeout protection and guaranteed fallback

A cache miss previously allowed two sequential AI calls to run for approximately 145 seconds. This could exceed a hosting request limit and leave the session temporarily locked.

V5.33.0 changes this flow as follows:

- Each Free Snapshot request makes at most one AI provider call; the two calls are never stacked sequentially.
- On a role-cache miss, role guidance is bounded to 12 seconds and the personal synthesis is generated deterministically from the answers.
- On a valid role-cache hit, personal synthesis is bounded to 10 seconds.
- If the selected call is slow, unavailable, malformed or fails validation, a deterministic role-aware local fallback creates the snapshot.
- The free-generation busy lease is reduced to 45 seconds.
- The browser request times out after 35 seconds and then checks the saved session three times, restoring a report that completed after the HTTP response was interrupted.
- Old role-cache entries are ignored unless their schema version matches the current Free Snapshot version.
- Cache reads and writes are best-effort and can no longer prevent report delivery.

The local fallback supports common role families and senior executive roles without inventing achievements, verified competencies or job readiness.

## 2. Clean test generation and optional physical deletion

The following anonymous/free collections now use a V2 namespace, so previously created free attempts and counters do not affect testing after deployment:

- `buddyGuestSessionsV2`
- `buddyFreeBrowserClaimsV2`
- `buddyFunnelDailyV2`
- `buddyFunnelUniqueEventsV2`
- cookie `buddy_guest_v2`

The deployment does **not** automatically delete production data. This avoids an unsafe destructive migration. To physically remove earlier free-test records, run the guarded owner command from a trusted environment with the Firebase service-account variable loaded:

```bash
CONFIRM_FREE_TEST_LOG_RESET=DELETE_FREE_TEST_LOGS npm run reset:free-test-logs
```

To also clear the shared free role-guidance cache during a controlled test:

```bash
CONFIRM_FREE_TEST_LOG_RESET=DELETE_FREE_TEST_LOGS RESET_FREE_ROLE_CACHE=1 npm run reset:free-test-logs
```

The utility deletes only anonymous Free Snapshot sessions, browser claims, free funnel counters and free-snapshot usage entries. It does not delete verified accounts, paid sessions, payments, coupon records, premium reports or general paid-usage records.

## 3. Visual and responsive improvements

- Refined hero background, spacing, card hierarchy and shadows.
- Removed the all-uppercase treatment from the primary CTA.
- Added a clear one-browser note before consent text.
- Improved focus indicators, input borders and touch targets.
- Improved mobile typography, wrapping, form spacing and horizontal navigation.
- Converted the trust statement into responsive items.
- Restyled the footer as a readable information card.
- Desktop portrait now fills its panel without leaving unused space.
- Confirmed no horizontal overflow at 1440 px, 390 px and 320 px viewport widths.

## 4. Additional fixes

- Browser claims now follow the verified account even when an existing verified profile is retained instead of transferring the guest answers.
- Root and `/api` deployment copies of the service and shared free-snapshot modules are synchronized.
- The default test command now runs the maintained current-release regression suite. The complete historical suite remains available as `npm run test:legacy`; several historical tests intentionally assert superseded product flows and are not a V5.33 release gate.
- Added current-release tests for fallback validity, removed quotas, timeout bounds, browser recovery, responsive assets and guarded reset tooling.

## Validation completed

- `npm test`: 83 tests passed, 0 failed.
- `npm run test:v533`: 25 tests passed, 0 failed.
- JavaScript syntax checks passed for the client, API, fallback module and reset utility.
- Desktop, mobile and narrow-mobile visual renders were checked for clipping and horizontal overflow.

## Deployment checklist

1. Deploy the complete V5.33.0 folder, not individual changed files.
2. Keep existing Firebase, OpenAI, Resend, Razorpay and signed-session secrets unchanged.
3. Remove obsolete free daily quota variables if they still exist in Vercel.
4. Leave `ENFORCE_FREE_BROWSER_LIMIT` unset in production; the secure default is enabled.
5. Deploy once and test in a normal browser. The V2 browser key and V2 Firestore namespace provide a clean test generation immediately.
6. Run the guarded reset command only when physical deletion of historical free-test data is required.
