# AI Early Career Guide - Career Buddy

**Current release: V5.33.0**

Career Buddy is the professional career-guidance application deployed under:

`https://www.aiearlycareerguide.com/professionals/`

Deploy this project from the `aiearlycareerguide-career-buddy` repository. Do not upload it to the student assessment or main-website repository.

## What V5.33.0 changes

- Removes all overall and network-based daily limits from the Free Career Snapshot.
- Enforces only one free assessment per browser, enabled by default.
- Claims the browser atomically at assessment start and restores the same unfinished guest session when possible.
- Uses at most one bounded AI provider call per Free Snapshot request and always falls back to deterministic role-aware guidance if AI is slow or unavailable.
- Adds client-side timeout recovery so a saved snapshot is restored after an interrupted response.
- Uses new V2 guest, browser-claim and funnel namespaces for a clean testing generation.
- Improves desktop and mobile visual hierarchy, focus states, form spacing, touch targets and footer readability.
- Synchronizes duplicate deployment files and adds current regression coverage.

See [V5_33_RELEASE_NOTES.md](V5_33_RELEASE_NOTES.md) for the detailed implementation and deployment checklist.

## Free Career Discovery

The free journey asks eight short questions, with a conditional ninth career-interests question when the user is still exploring. It creates a concise career snapshot with:

- current direction and self-reported strengths;
- role-relevant competencies;
- a transferable advantage;
- one target pathway, or three exploratory alternatives;
- three practical next moves;
- a description of what the paid competency assessment evaluates.

The free report does not claim verified competence, job readiness, guaranteed outcomes or a detailed paid development roadmap.

## Testing

Run the maintained current-release regression suite:

```bash
npm test
```

Run the focused V5.33 release checks:

```bash
npm run test:v533
```

The full historical compatibility suite is retained for audit purposes:

```bash
npm run test:legacy
```

Some historical tests assert product behaviour that was deliberately replaced in later releases; they are not the current deployment gate.

## Free-test data reset

V5.33.0 uses new V2 anonymous namespaces, so older free attempts do not block a fresh deployment test. Physical deletion is optional and deliberately guarded:

```bash
CONFIRM_FREE_TEST_LOG_RESET=DELETE_FREE_TEST_LOGS npm run reset:free-test-logs
```

The command requires `FIREBASE_SERVICE_ACCOUNT_JSON` and deletes only anonymous Free Snapshot sessions, browser claims, free funnel counters and free-snapshot usage records. It does not delete verified accounts, payments, coupons or premium reports.

## Production configuration

The existing Firebase, OpenAI, Resend, Razorpay and signed-session settings remain required. See [PRODUCTION-SETUP.md](PRODUCTION-SETUP.md).

Important V5.33 settings:

- Leave `ENFORCE_FREE_BROWSER_LIMIT` unset in production. The default is enabled.
- Use `ENFORCE_FREE_BROWSER_LIMIT=0` only for intentional local QA.
- Former variables `FREE_REPORT_DAILY_LIMIT`, `GUEST_REPORTS_PER_IP_DAY` and `GUEST_STARTS_PER_IP_DAY` are no longer used.
- Set `FREE_SNAPSHOT_PERSONAL_AI=0` only when deliberately forcing the deterministic local Free Snapshot mode.

Keep live payment security settings unchanged unless you are deliberately validating a live transaction.
