# V5.32.3 — Free snapshot daily quota removed

- Removed the global `FREE_REPORT_DAILY_LIMIT` check and all `buddyPreviewLimits` reservation/completion writes from free snapshot generation.
- Removed the guest-only `GUEST_REPORTS_PER_IP_DAY` / `buddyGuestReportLimitsV1` restriction from free snapshot generation.
- Removed the API config field that advertised the global free-report cap.
- Removed the frontend capacity-reached state and lockout. Free snapshot generation is now limited only by normal request/session validation and technical availability.
- Existing Vercel environment variables `FREE_REPORT_DAILY_LIMIT` and `GUEST_REPORTS_PER_IP_DAY` are ignored by this version and can be deleted.
- Guest session-start protections and paid-product entitlements are unchanged.

Validation: JavaScript syntax checks passed; targeted V5.31/V5.32 guest and conversion tests passed (19/19). The full historical test suite has unrelated existing failures and was not fully green.
