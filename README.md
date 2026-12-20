# OmniScribe

[Русская версия (README.ru.md)](README.ru.md)

OmniScribe is a static, browser-based OCR tool for extracting text and Unicode emojis from batches of images using the Google Gemini REST API. It supports mixed English, Russian, and Arabic content, uses one fixed stable model (`gemini-3.5-flash-lite`), and exports batch results to TXT, Markdown, JSON, or image-based PDF.

**Live demo:** <https://adel-dev-2001.github.io/omniscribe/>

## Reviewer Notes

OmniScribe is a client-only React + TypeScript OCR workspace that sends image batches directly from the browser to Google's Gemini REST API using a user-supplied key. It adds sequential batch orchestration with rate-limit wait-and-retry, structured problem notices, an offline demo mode, trilingual RTL/LTR UI (`en`, `ru`, `ar`), and TXT/Markdown/JSON/PDF export.

- **Live demo:** <https://adel-dev-2001.github.io/omniscribe/>
- **Try without an API key (Demo mode):** Open the live demo (or run locally), click **Try demo (no API key)** below the dropzone, then click **Extract** to walk through the full workspace, text editor, Unicode emoji inspector, language switching, and TXT/Markdown/JSON/PDF exports with zero network requests.
- **Run locally:**
  ```bash
  npm ci
  npm run dev
  ```
  Then open `http://localhost:3000` and click **Try demo (no API key)**.

As of 6 December 2026, Russia does not appear in Google's published list of supported regions for the Gemini API (<https://aistudio.google.com/docs/available-regions>). Check that page for the current list. In an unsupported region the app explains the problem, and demo mode lets you explore the interface and exports without an API key. Demo results are sample data, not OCR output.

## Screenshots

Live captures from OmniScribe using `gemini-3.5-flash-lite` (API key masked; metadata stripped).

<table align="center">
  <tr>
    <td align="center">
      <img src="docs/screenshots/workspace-ocr.png" alt="OmniScribe OCR workspace showing a completed multilingual extraction with Korean, Russian, and English text and six emojis" width="400" />
      <br /><sub>OCR workspace after live extraction</sub>
    </td>
    <td align="center">
      <img src="docs/screenshots/settings-connection.png" alt="API Key and Model Settings modal displaying Connection OK for Gemini 3.5 Flash-Lite with the API key masked" width="400" />
      <br /><sub>Connection check with masked API key</sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="docs/screenshots/export-modal.png" alt="Export Results modal showing TXT, PDF, Markdown, and JSON format options for one ready item" width="400" />
      <br /><sub>Export options modal</sub>
    </td>
    <td align="center">
      <img src="docs/screenshots/pdf-report.png" alt="Exported OmniScribe image-based PDF report preserving Korean, Russian, and English text with emojis" width="400" />
      <br /><sub>Exported image-based PDF report (captured on v2.6.1)</sub>
    </td>
  </tr>
</table>

## Quick Start

Requires Node.js `>= 22.12` (see `.nvmrc`) and `npm`.

```bash
npm ci
npm run dev
```

The development server starts on `http://localhost:3000`.

## Usage

1. To explore the interface without a key, click **Try demo (no API key)** below the dropzone.
2. For real OCR, create a Google Gemini API key in [Google AI Studio](https://aistudio.google.com/).
3. Recommended: in Google Cloud / AI Studio credentials settings, restrict the key by HTTP referrer (`https://adel-dev-2001.github.io/*` and `http://localhost:3000/*`) and restrict API access to the **Generative Language API**.
4. Open **Set API Key** in the header, paste your key (which triggers an automatic connection check, or click **Check connection**), leave **Remember on this device** unchecked for `sessionStorage`-only storage, and click **Save & Apply Changes**.
5. Drop, select, or paste (`Ctrl+V`) up to 20 raster images (`PNG`, `JPEG`, `WebP`, `BMP`, `GIF`, max 10 MB each), run extraction, review or edit results, and export.

## Model

OmniScribe uses one fixed Gemini model and never calls `models.list`:

| Model ID | Role | Notes |
| :--- | :--- | :--- |
| `gemini-3.5-flash-lite` | Fast, economical multimodal OCR (`Gemini 3.5 Flash-Lite`) | Sole model used for all live requests and exports |

Model ID checked against Google's published model list on 6 December 2026. Free-tier availability and limits are set by Google and can change; see Google's pricing page (<https://ai.google.dev/gemini-api/docs/pricing>).

**Why one fixed model?** Using a single stable GA model ensures reproducible results (every extraction and export comes from the same model), keeps one clean request code path, and avoids runtime `models.list` catalog traffic.

**Trade-offs:** There is no automatic fallback to another model. If Google retires or restricts `gemini-3.5-flash-lite`, extraction stops with a clear `model_unavailable` notice until a release updates `src/api/gemini/model.ts` (see Google's [deprecations page](https://ai.google.dev/gemini-api/docs/deprecations)). Your key's free-tier limits also apply to this single model, so large batches may pause more often during per-minute rate limits.

### Rate-Limit Waiting, Retry, and What the User Sees

- **Short per-minute rate limits (`HTTP 429`):** When Google returns a non-daily `429` with a retry delay of `<= 65 s` (or no delay, in which case the app defaults to `60 s`), the batch puts that image back to `queued`, clears its error, shows a live `role="status"` countdown banner (`Rate limit reached. Continuing in {seconds} s...`), waits for that delay plus a `1 s` margin (the `65 s` cap is checked against the delay without the margin; at most `5` waits per batch), and retries the **same** image so it is never lost.
- **Canceling a wait:** Clicking **Stop** cancels the countdown immediately and returns remaining queued images to `idle` without retrying.
- **When the batch stops instead:** A daily limit (`PerDay` violation), a retry delay longer than `65 s`, or a sixth rate-limit hit in the same batch stops the batch immediately, resets remaining queued images to `idle`, and displays the inline problem banner with the retry time when Google reports one. Single-image extraction never auto-waits and reports a `429` immediately.
- **Visibility:** Every image card, result modal, and exported document displays the exact model ID (`gemini-3.5-flash-lite` for live OCR or `demo (sample data, no API call)` in demo mode).
- **Worked example (10-image batch):** Images 1-5 succeed on `gemini-3.5-flash-lite`. On image 6, Google returns HTTP `429` with a `30 s` retry delay. Instead of failing image 6, the batch returns image 6 to `queued`, displays `"Rate limit reached. Continuing in 31 s..."` (30 s plus 1 s margin) counting down each second, retries image 6 when the timer finishes, succeeds, and completes images 7-10 without dropping any item.
- Retry delay parsing (`RetryInfo.retryDelay`) and daily limit detection (`QuotaFailure` violations) follow Google's documented error structure and have not been verified against live Google responses.

## Troubleshooting

When a blocking error occurs, an inline problem notice (`role="alert"`) appears at the top of the workspace above the batch controls and image list, never covering the extract buttons on narrow screens.

| Message | Cause | Fix |
| :--- | :--- | :--- |
| **Invalid API key** | Google rejected this key (`401` or `API_KEY_INVALID`). | Copy the complete key again or create a new one in Google AI Studio. |
| **API key restricted** | The key exists, but this request is not allowed (`403`). | If the key has restrictions, allow this site's address under HTTP referrers and allow the Generative Language API. |
| **Gemini API unavailable in this region** | Google reports the Gemini API as unavailable for this location or account setup (`FAILED_PRECONDITION` or unsupported-region message). | Check Google's [supported regions list](https://aistudio.google.com/docs/available-regions) or use demo mode. |
| **Rate limit reached** | `gemini-3.5-flash-lite` reached a daily limit, a delay longer than `65 s`, or the per-batch wait cap. | Wait (using the reported retry time when shown) and try again, or use another key. |
| **Model unavailable for this key** | This key cannot see `gemini-3.5-flash-lite` (`HTTP 404`). | Create the key in Google AI Studio and make sure the Gemini API is enabled for its project. |
| **Could not reach Google / Request timed out** | The browser could not reach `generativelanguage.googleapis.com` or Google did not answer in time (`network` / `timeout`). | Check your connection, firewall rules, or extensions blocking `googleapis.com`, try again, or use demo mode to explore the interface without a key. |
| **Unexpected API error (HTTP `500`/`502`/`503`/`504`)** | Google returned a transient server error twice (OmniScribe automatically retries the same request once after `2 s` before reporting a failure, without counting against rate-limit waits). | Wait a moment and try again, or inspect the technical details below. |

## Architecture

OmniScribe has no application backend. Images are kept in memory as `File` objects and object URLs (`URL.createObjectURL`) and read lazily only when extraction starts. Before each live request, the browser renders the image onto an off-screen HTML5 Canvas over a white background, scales dimensions above `2048 px` down proportionally, and encodes it as JPEG (`0.92` quality). Images that cannot be decoded by the browser fail locally with `unreadable_image` instead of sending raw bytes.

Requests go directly from the browser over HTTPS to `https://generativelanguage.googleapis.com/v1beta` with the API key in the `x-goog-api-key` header:

- **Connection check (`GET /v1beta/models/gemini-3.5-flash-lite`):** Runs when a plausible key is pasted, when the key input blurs with an unchecked plausible key, or when **Check connection** is clicked (never while pausing mid-typing). It consumes no generation quota. HTTP `200` confirms key acceptance and model visibility; `404` reports `model_unavailable`; other failures map through `classifyHttpError` and offer redacted **Copy diagnostics** and demo mode.
- **Extraction (`POST /v1beta/models/gemini-3.5-flash-lite:generateContent`):** Sends the image part before the text prompt with `maxOutputTokens = 16384` and `thinkingConfig.thinkingLevel = "low"`, omitting sampling parameters (`temperature`, `topP`) per Google's Gemini 3.x guidance, retries once after an abortable `2 s` pause on transient HTTP `500`/`502`/`503`/`504` responses (without counting against batch rate-limit waits), and degrades cleanly across up to 3 strategies on HTTP `400` (retry without `thinkingConfig`, then inline system prompt).
- **Batch stop and retry rules:** Short per-minute `429` responses wait for the reported delay (or `60 s` default) plus a `1 s` margin (with the `65 s` cap checked before the margin, max `5` waits per batch, abortable via **Stop**) and retry the same image. Fatal errors (`invalid_key`, `permission_denied`, `region_unavailable`, `model_unavailable`, non-retryable `quota`) and two consecutive `network`/`timeout` failures stop the batch immediately, reset queued items to `idle`, and display the inline `ProblemBanner` at the top of the workspace. A single transient `network`/`timeout` error marks that image and lets the batch continue.
- **Demo mode:** Draws three local multilingual sample images (`en`, `ru`, `ar`) onto `1200x340` HTML5 Canvases (56 px horizontal padding, auto-fitted font size between 24 and 36 px via `fitFontSize`, awaiting self-hosted `Inter` and `Cairo` fonts), runs a dedicated offline demo adapter (`extractDemoResult`) with zero network calls and no API key, and labels every output and export with `demo (sample data, no API call)`.
- `jspdf` and `html2canvas` are loaded dynamically only when exporting PDF files. UI and PDF fonts (`Inter`, `Cairo`, `JetBrains Mono`) are self-hosted via `@fontsource`.

## Design Decisions

- **One fixed stable model (`gemini-3.5-flash-lite`):** Eliminates runtime `models.list` traffic, model-ranking complexity, and cross-model output drift so every batch item and export is reproducible from the same model.
- **Wait-and-retry on short rate limits:** Pausing with an abortable countdown and retrying the same image recovers from free-tier per-minute bursts without silently losing queued images.
- **Honest, clearly labeled demo mode:** Reviewers in regions or networks where Gemini API is unreachable (or without a key handy) can verify the workspace, editor, Unicode emoji inspector, RTL switching, and exporters offline. Demo mode draws ground-truth sample text into local canvas images and stamps `demo (sample data, no API call)` onto every card, modal, and export so sample data can never be mistaken for live OCR output.
- **Bring-your-own-key static app:** Running without a backend removes server hosting and central credential handling; each user provides their own Gemini API key in `sessionStorage` by default. The trade-off is that same-origin scripts or browser extensions can read web storage, so multi-user deployments should place a backend proxy in front of Google's API.
- **Image-based PDF export:** PDFs are rendered from off-screen DOM nodes via `html2canvas` and `jsPDF` (`0.92` JPEG pages) so mixed Latin, Cyrillic, Arabic RTL shaping, and color Unicode emojis match browser rendering without shipping heavy font-embedding or BiDi layout engines. Each text line is tagged as a breakable block and canvas size is capped at `16,000,000` pixels and `16,000 px` height (intended to stay within typical backing-store limits; not verified on iOS).
- **`2048 px` image dimension cap:** Scaling images to at most `2048 px` on the longer edge and re-encoding as `0.92` JPEG over a white background normalizes formats like BMP, GIF, and transparent PNGs for Gemini while bounding payload size and token cost. The `2048 px` cap has not been benchmarked on dense text.

## Project Structure

```text
src/
  api/gemini/         REST client, model constant, connection check, diagnostics, apiKey, errors, prompt
  features/
    demo/             samples, renderSampleImages (fitFontSize), demoExtractor, useDemoMode, DemoBanner
    upload/           BatchDropzone, DropzoneNotice, usePasteImages, MIME validation, canvas scaling, image factory
    extraction/       useBatchProcessor, useImageQueue, useExtractionRunner, applyOutcome, batchLoop, BatchControls, ImagePreviewList, ImageCard, ResultModal (+ ResultHeader, ResultActions, ResultStatsBar, EmojiPanel)
    settings/         useSettings, useSettingsModalState, ModelSelectorModal, ApiKeyField, ConnectionStatus, ModelInfoCard, storage
    export/           ExportModal, FormatPicker, ExportOptionsForm, download/slug helpers, exporters/{txt,markdown,json,pdf/{layout,render,pagination,index}}
  components/
    layout/           Header, Footer
    landing/          HeroSection, FeaturesSection, FaqSection
    ui/               Button, Modal, ProblemBanner, Logo, StatCard, fieldClasses
  hooks/              useFocusTrap, useTimeout, useCopyToClipboard, useDocumentMeta
  i18n/               en/ru/ar dictionaries, problemText, LanguageContext, formatters
  lib/                textAnalysis, segmenter, images, limits, siteMeta, version
  styles/             Self-hosted @fontsource imports
  types/              Shared TypeScript interfaces
scripts/
  generate-icons.mjs  Cross-platform PNG icon and OG image generator (sharp)
```

## Security and Privacy

- **Bring-your-own-key model:** No API key is embedded in the bundle. Each user provides their own Google Gemini API key directly in the browser.
- **Demo mode:** Makes no network requests and stores nothing.
- **Storage:** By default, the key is saved in `window.sessionStorage` (`omniscribe_api_key_v1`) and cleared when the tab closes. Enabling **Remember on this device** stores it in `window.localStorage`. Non-secret preferences are stored separately in `window.localStorage` (`omniscribe_settings_v9`). Any script or browser extension executing on the same origin can read web storage.
- **External hosts:** Fonts are self-hosted via `@fontsource`; the production CSP restricts `connect-src` to `https://generativelanguage.googleapis.com` only.
- **Data sent to Google:** Selected images are sent directly from your browser to Google's Gemini API for OCR. Review the [Google Gemini API Terms of Service](https://ai.google.dev/gemini-api/terms) before processing confidential documents.
- See [SECURITY.md](SECURITY.md) for the full threat model, key restriction steps, CSP details, and vulnerability reporting.

## Limitations

- Only one fixed model (`gemini-3.5-flash-lite`) is used, with no fallback model; retiring or replacing it requires updating `src/api/gemini/model.ts` and shipping a new release.
- OCR runs on Google's Gemini API, so real selected images leave the device to reach Google over HTTPS, and regional/free-tier availability is governed by Google.
- Demo mode results are ground-truth sample data drawn into local images, not OCR output.
- `RetryInfo` / `QuotaFailure` parsing for HTTP `429` and region-restriction detection follow Google's documented error structure and have not been verified against live Google error responses.
- PDF output is rasterized via `html2canvas` (`0.92` JPEG), so text inside exported PDFs is not selectable or searchable.
- PDF rendering caps canvas dimensions at `16,000,000` pixels and `16,000 px` height to avoid browser canvas memory limits. Large batches automatically downscale or split into multiple PDF files; a single unbroken line taller than one A4 page will still split across pages.
- OCR accuracy depends on the model and image quality; no accuracy benchmark suite is included.
- A `<meta>` CSP cannot enforce `frame-ancestors` on GitHub Pages, and `style-src` keeps `'unsafe-inline'` for `html2canvas` runtime style injection.
- Browser support relies on standard Web APIs: `Canvas`, `FileReader`, `fetch`, `AbortController`, and `Intl.Segmenter` (with a fallback when `Intl.Segmenter` is unavailable).

## Scripts

- `npm run dev` - Start Vite dev server on port `3000`.
- `npm run typecheck` - Run `tsc --noEmit` on app and build configs.
- `npm run lint` - Run ESLint (`@eslint/js` + `typescript-eslint` + `eslint-plugin-react-hooks`).
- `npm run format` / `npm run format:check` - Format or check code formatting with Prettier across `src/`, `scripts/**/*.mjs`, `vite.config.ts`, and `eslint.config.js`.
- `npm test` - Run Vitest unit, hook, and component tests.
- `npm run test:coverage` - Run `vitest run --coverage` using `@vitest/coverage-v8` (text summary + HTML report in `coverage/`).
- `npm run build` - Typecheck and build production assets (including generated `sitemap.xml` and `robots.txt`).
- `npm run preview` - Serve the production `dist/` build locally.

## Testing

Unit, hook, and `jsdom` component tests live next to the modules they cover (`*.test.ts` / `*.test.tsx`) and run with Vitest:

```bash
npm test
npm run test:coverage
```

Tests cover:

- **Gemini REST client and connection checks:** single-model requests (`temperature`/`topP` omitted, `thinkingLevel: "low"`), single abortable `2 s` retry on HTTP `500`/`502`/`503`/`504`, HTTP `400` strategy retries, `404` -> `model_unavailable`, `region_unavailable`, daily vs per-minute `429` + `RetryInfo`, single-request `GET /v1beta/models/gemini-3.5-flash-lite` checks, and redacted diagnostics formatting.
- **Batch orchestration and retries:** wait-and-retry on short per-minute `429`s (`1 s` margin, countdown, Stop abort, `60 s` fallback, `5`-wait cap, `> 65 s` stop, daily stop) and the two-consecutive-network stop rule.
- **Offline demo mode and UI states:** demo helpers (`fitFontSize`, zero `fetch` calls, `demoFailed`), paste/blur connection triggers and the exit-button blur guard in `ModelSelectorModal`, and inline `ProblemBanner`, `ConnectionStatus`, `BatchControls`, `BatchDropzone`, and `App` states.
- **Storage and exports:** storage `v9` migrations (`v8`/`v7`/`v6`), PDF page-break planning, model attribution across TXT, Markdown, JSON, and PDF, and Unicode filename slugs.
- **Validation, text analysis, and i18n:** grapheme/emoji/keycap counting, MIME/decode validation, and i18n parity and problem-text coverage.

## Development Disclosure

OmniScribe was designed, tested, and reviewed by Adel Mohamed, using AI coding assistants extensively for implementation, refactoring, tests, and documentation. Every release is verified through TypeScript strict checking, ESLint, Prettier, Vitest unit/component tests, production Vite builds, GitHub Actions CI, and manual testing.

## License

Released under the [MIT License](LICENSE). See [CHANGELOG.md](CHANGELOG.md) for release notes.
