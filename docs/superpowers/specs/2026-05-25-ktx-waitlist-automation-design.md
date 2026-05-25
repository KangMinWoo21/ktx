# KTX Waitlist Automation Design

## Goal

Build a Windows desktop automation that uses the PC web LetsKorail site in Chrome to apply for KTX waitlist reservations. The automation reads trip conditions from a local config file, searches a configured departure time range, and applies for every available waitlist option in that range until none remain or Korail blocks further applications.

The automation stops at waitlist application completion. It does not pay, issue tickets, bypass identity checks, solve CAPTCHAs, or force access through service restrictions.

## User Choices

- Target: PC web LetsKorail site.
- Browser: Chrome with the user's existing profile, saved login, and autofill.
- Input: local `config.json`.
- Selection rule: apply for all available waitlist entries within the configured departure time range.
- Completion target: waitlist application completed and recorded in logs.

## Architecture

The project will be a small Playwright-based Node.js tool.

- `config.json` stores route, date, time range, passenger count, seat preferences, polling interval, and run window.
- `src/config` validates and normalizes the config.
- `src/browser` launches Chrome with the user's selected profile or a configured profile path.
- `src/korail` contains LetsKorail page actions: open site, detect login, search trains, scan result rows, apply waitlist, and return to results.
- `src/logger` writes timestamped status messages and failure context.
- `screenshots/` stores evidence when the site shows an unexpected state.

The code should keep site selectors in one place so a future LetsKorail UI change is easier to repair.

## Flow

1. Load and validate `config.json`.
2. Launch Chrome with the configured user profile.
3. Open LetsKorail.
4. Check whether the user is logged in.
5. If login is required, use the visible login form and Chrome saved credentials or autofill. If credentials do not fill or login requires manual verification, stop with a clear log and screenshot.
6. Search trains using the configured departure station, arrival station, date, time range, passengers, and seat options.
7. Read the result table and filter rows inside the configured time range.
8. For each matching row that exposes a usable `예약대기` action:
   - skip it if already attempted in the current run,
   - click the waitlist action,
   - proceed through confirmation screens until the application is complete,
   - log the train time, train number if visible, and result,
   - return to the search results.
9. If Korail reports an application limit, duplicate request, unavailable waitlist, maintenance, login expiry, CAPTCHA, identity verification, or another blocking state, log it and either continue to the next row when safe or stop when the state affects the whole session.
10. When no more waitlist actions are available, wait for the configured polling interval and search again until the run window ends or at least one stop condition occurs.

## Stop Conditions

The automation stops when:

- the configured run end time is reached,
- Korail reports a waitlist application limit,
- login cannot be completed through Chrome saved login/autofill,
- CAPTCHA, identity verification, or a security challenge appears,
- the site is under maintenance or repeatedly errors,
- a configured maximum attempt count is reached,
- the user interrupts the process.

## Safety And Rate Limits

The default polling interval should be conservative, with a small random jitter, to avoid aggressive repeated requests. The tool should avoid parallel browser sessions and should apply waitlists sequentially. It should never inspect or extract Chrome passwords, cookies, or private browser storage.

## Configuration Shape

Example:

```json
{
  "korailUrl": "https://www.korail.com/ticket/search/general",
  "chromeProfilePath": "",
  "trip": {
    "departureStation": "서울",
    "arrivalStation": "부산",
    "date": "2026-06-01",
    "departureTimeFrom": "03:00",
    "departureTimeTo": "06:00",
    "passengers": 1,
    "trainTypes": ["KTX"],
    "seatType": "일반실"
  },
  "polling": {
    "intervalSeconds": 30,
    "jitterSeconds": 5,
    "runFrom": "02:55",
    "runUntil": "03:30",
    "maxAttempts": 100
  }
}
```

An empty `chromeProfilePath` means the tool uses the default Chrome profile path for the current Windows user. The implementation may later support explicit profile paths if the default profile is not the one with saved Korail login.

## Logging

Logs should include:

- run start and selected config summary,
- login state,
- each search attempt,
- each visible waitlist candidate,
- each successful application,
- each skipped row and reason,
- stop reason.

Unexpected pages or errors should create a screenshot and include the screenshot path in the log.

## Testing

Testing will focus on code that does not require hitting Korail:

- config validation accepts valid Korean station names, dates, time ranges, and polling values,
- invalid config gives actionable error messages,
- time range filtering includes boundary times,
- waitlist row parsing works from saved or mocked HTML snippets,
- application loop skips already-attempted rows and stops on global limit states.

Browser interaction with the live LetsKorail site will be verified manually because the site state, login, and waitlist availability are external and time-sensitive.

## Open Risks

- LetsKorail selectors and flows may change.
- Chrome saved login may not autofill in an automated profile session.
- Korail may require manual verification, CAPTCHA, or additional popups.
- Waitlist application limits may prevent applying for every candidate.
- The reservation waitlist button may only appear under specific seat or direct-train conditions.

The first implementation should prioritize clear logs and screenshots so these cases are diagnosable rather than hidden.
