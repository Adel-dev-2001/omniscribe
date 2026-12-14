# Security Policy

## Supported Versions

Security updates are applied on the `main` branch for the current `2.6.x` release series.

| Version | Supported |
| :--- | :--- |
| `2.6.x` | Yes |
| `< 2.6.0` | No |

## Reporting a Vulnerability

Do not open public GitHub issues for security vulnerabilities. Report them privately through [GitHub Security Advisories](https://github.com/Adel-dev-2001/omniscribe/security/advisories/new) with reproduction steps, affected behavior, and your browser/OS version. Never attach live API keys or sensitive documents to a report.

## Why the Key Lives in the Browser

Google recommends against embedding developer-owned API keys in client-side applications because anything shipped in a browser bundle can be extracted. OmniScribe does not ship any embedded API key; it follows a bring-your-own-key model where each user enters their own Google AI Studio key directly in their browser.

If you use OmniScribe regularly, create a dedicated key in Google Cloud / AI Studio and apply both restrictions:

1. Application restriction (Websites / HTTP referrers): allow only your deployed origin (for example `https://adel-dev-2001.github.io/*`) and `http://localhost:3000/*` for local development.
2. API restriction: limit the key strictly to the Generative Language API.

For multi-user or commercial production deployments, put a backend proxy server between the browser and Google's API so credentials never reach the client.

## Architecture and Threat Model

OmniScribe runs entirely in the browser as a static app with no backend, proxy, or database. UI and PDF fonts (`Inter`, `Cairo`, `JetBrains Mono`) are self-hosted via `@fontsource` packages, so the production Content Security Policy restricts external network access to a single host:

- `https://generativelanguage.googleapis.com` for the connection check (`GET /v1beta/models/gemini-3.5-flash-lite`) and OCR requests (`POST /v1beta/models/gemini-3.5-flash-lite:generateContent`).

Demo mode runs entirely locally in memory, makes no network requests, and stores nothing.

Key storage and transmission:

- By default, the API key is stored in `window.sessionStorage` (`omniscribe_api_key_v1`) and cleared when the tab closes.
- Checking "Remember on this device" stores the key in `window.localStorage` instead; avoid enabling this on shared computers.
- Non-secret preferences live in `window.localStorage` (`omniscribe_settings_v9`).
- The key is transmitted only in the `x-goog-api-key` HTTP header, never in URL query parameters.
- Diagnostic text copied from the settings connection panel redacts both the configured API key and key-like tokens.

CSP constraints on static hosting:

- `style-src` includes `'unsafe-inline'` because `html2canvas` injects a runtime `<style>` element during client-side PDF capture and static GitHub Pages hosting cannot attach per-request CSP nonces. Our application code uses DOM construction (`createElement` + `textContent`) rather than `innerHTML` for PDF rendering.
- A `<meta http-equiv="Content-Security-Policy">` tag cannot enforce `frame-ancestors` (a browser specification limit; GitHub Pages does not allow custom HTTP response headers).

## Scope

Out of scope (inherent to static client-side apps):

- Reading `sessionStorage` or `localStorage` when an attacker already has script execution on the origin or via a malicious browser extension.
- Server-side retention or logging by Google's Gemini API.
- Slowdowns or memory exhaustion caused solely by files the user loads into their own browser tab.

In scope:

- Cross-site scripting (XSS) or HTML injection through filenames, clipboard paste, SVG uploads, API error messages, or the DOM rendered during PDF export.
- Content Security Policy weaknesses or bypasses.
- Accidental API key leakage into request URLs, exported reports, diagnostics text, console output, or error UI.
