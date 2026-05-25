# KTX Waitlist Automation

Windows desktop automation for applying to available KTX waitlist entries on the PC web LetsKorail site.

## Setup

```powershell
npm install
Copy-Item config.example.json config.json
```

Edit `config.json` with your route, date, time range, and run window.

## Run

```powershell
npm start
```

The tool uses Chrome saved login/autofill. It stops if manual verification, CAPTCHA, or a security challenge appears.

## Scope

This applies for waitlist reservations only. It does not pay, issue tickets, bypass verification, or inspect saved Chrome passwords or cookies.
