# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [2.6.2] - 2026-12-20

### Added
- Four cropped, metadata-free PNG screenshots under `docs/screenshots/` (`workspace-ocr.png`, `settings-connection.png`, `export-modal.png`, `pdf-report.png`) embedded in a centered table in `README.md` and `README.ru.md`.

### Changed
- Pinned all GitHub Actions in `.github/workflows/deploy.yml` to commit SHAs (keeping `@v4`/`@v3`/`@v5` tags in comments) and updated `.nvmrc` to Node `24` (keeping `engines.node` `>=22.12`).
- Added singular count labels for `1` item/image in `BatchControls` and `ExportModal` across `en`, `ru`, and `ar`.
- Clarified client-only wording (`select`/`process` instead of `upload`) across `index.html`, `README.md`, `README.ru.md`, and `src/i18n/{en,ru,ar}.ts`.
- Updated `json.ts` and `pdf/layout.ts` exports to respect `includeMetadata` and `includeStats` options, and aggregated split PDF summary statistics across the full batch.
- Updated `useDocumentMeta.ts` to keep `twitter:title` and `twitter:description` aligned on language changes.
- Improved accessibility: added `aria-hidden="true"` to decorative `lucide-react` icons, fixed heading hierarchy (`h4` to `h3`) in `ProblemBanner` and `ImageCard`, added `aria-label` to the `ResultModal` edit textarea and `ResultStatsBar` mode group, added `dir="auto"` to `ExportOptionsForm` text inputs, and added `referrerPolicy="no-referrer"` to external links.
- Added `<meta name="twitter:image:alt">` in `index.html`, removed redundant `author.sameAs`, and updated `problemNetworkFix` wording in `en`, `ru`, and `ar` to reference proxy or firewall rules.
- Updated `ResultModal` footer in offline demo mode to show the localized demo label instead of "Processed with Google Gemini API".
- Added `.env`, `.env.*`, `Thumbs.db` to `.gitignore` and removed the duplicate `coverage` entry.
- Fixed spacing (`60 s`) in the `[2.4.1]` changelog entry.

### Removed
- Unused `currentModel` translation key from `src/i18n/{types,en,ru,ar}.ts`.

## [2.6.1] - 2026-12-16

### Added
- `Development Disclosure` section in `README.md` and matching Russian section (`Сведения о разработке`) in `README.ru.md`.
- Closing license section (`Лицензия`) in `README.ru.md` matching `README.md`.

### Changed
- Updated `index.html` JSON-LD `author.knowsLanguage` to `["ar", "en"]` (keeping `WebSite.inLanguage` as `["en", "ru", "ar"]`) and clarified the first FAQ answer in `index.html` and `src/i18n/en.ts`.
- Standardized US English spelling (`Canceling`, `labeled`), angle-bracketed URLs, `Gemini 3.x` references, unit spacing (`px` and `s`), and plain hyphen ranges across `README.md`, `CHANGELOG.md`, `SECURITY.md`, and `src/i18n/en.ts`.
- Split the `Testing` summary paragraph in `README.md` into five concise bullet points.
- Refined Arabic wording for `settingsSubtitle`, `f1Desc`, and `a2` in `src/i18n/ar.ts`.
- Replaced hardcoded `KB` and `s` labels with localized `t.unitKb` and `t.unitSeconds` in `txt.ts`, `markdown.ts`, `ImageCard.tsx`, and `ResultStatsBar.tsx`.
- Replaced the repeated `Generated with OmniScribe` footer line in consolidated PDF exports (`pdf/layout.ts`) with the localized end-of-document label and date, and replaced nested parentheses in the `ResultModal` footer with a ` / ` separator.
- Adjusted `HeroSection` metric card heading styling so `Gemini 3.5 Flash-Lite` fits cleanly on one line on desktop viewports while preserving mobile layout.
- Added responsive and accessibility refinements: `whitespace-nowrap`, `min-w-0`, and `flex-shrink-0` guards across `Header`, `BatchControls`, `DemoBanner`, `ImageCard`, `ResultStatsBar`, `ApiKeyField`, and `EmojiPanel`; `max-w-[calc(100vw-2rem)]` on clipboard toast notices in `App.tsx`; vertical scroll constraints (`max-h-[90vh]`) on `ExportModal`; `aria-pressed` on the theme toggle; and `focus-visible` rings on interactive controls outside `Button` (`Header`, `EmojiPanel`, `ResultStatsBar`, `ImageCard`, `FormatPicker`, `FaqSection`).

### Removed
- Leftover internal `REVIEW_REPORT*.md` entries from `.gitignore`.

## [2.6.0] - 2026-12-06

### Added
- Single fixed model registry (`src/api/gemini/model.ts`) pinned to `gemini-3.5-flash-lite` (`Gemini 3.5 Flash-Lite`).
- `region_unavailable` and `model_unavailable` error codes in `GeminiErrorCode` and `isBatchFatal`.
- Single-request `GET /v1beta/models/gemini-3.5-flash-lite` connection check (`checkConnection`) that consumes no generation quota.
- Structured `getProblemText` (`title`, `cause`, `fix`) across English, Russian, and Arabic.
- Inline workspace `ProblemBanner` rendered at the top of the workspace with context-aware actions (including demo mode for `network` and `timeout`), collapsible redacted technical details, and non-focus-stealing scroll-into-view.
- Settings `ConnectionStatus` panel with paste/blur and explicit button triggers, read-only `ModelInfoCard`, and redacted **Copy diagnostics**.
- Automatic bounded wait-and-retry on short per-minute HTTP `429` responses (reported delay or `60 s` default plus a `1 s` margin, `65 s` cap checked before margin, at most `5` waits per batch, abortable via **Stop**) retrying the same queued image.
- Single abortable `2 s` retry on transient HTTP `500`, `502`, `503`, and `504` responses from `generateContent` without counting against rate-limit waits.
- Two-consecutive `network`/`timeout` failure batch stop rule.
- Offline demo mode (`src/features/demo/`) with locally rendered `1200x340` English, Russian, and Arabic canvas sample images (auto-fitted 24-36 px font via `fitFontSize`), explicit `demo (sample data, no API call)` attribution, keyboard focus management, and zero network requests.
- "Does it work in my country?" FAQ entry in English, Russian, and Arabic.
- Russian documentation in `README.ru.md` and reviewer notes, model overview, rate-limit retry guide, and troubleshooting table in `README.md`.

### Changed
- Simplified `src/api/gemini/client.ts` to call `gemini-3.5-flash-lite` only, omitting sampling parameters (`temperature`, `topP`) per Gemini 3.x guidance, sending `thinkingLevel: "low"` with HTTP `400` strategy retries, mapping `404` to `model_unavailable`, and classifying `429` daily vs per-minute responses.
- Migrated settings storage to schema `omniscribe_settings_v9` (from `v8`, `v7`, and `v6`), dropping `selectedModel` and `autoDetectModel` while preserving preferences.
- Replaced automatic settings-modal opening on `invalid_key` and `permission_denied` during extraction with the inline `ProblemBanner`.
- Updated `SECURITY.md` for `2.6.x`, the single-model connection check, `v9` storage, and offline demo mode.

### Removed
- Dynamic model discovery (`discoverLatestGeminiModels`, `models.list` calls, `src/api/gemini/models.ts`, `src/api/gemini/fallbackModels.ts`, `useModelCatalog`, `refreshAndSelect`, and `batchContext.ts`).
- `autoDetectModel` and `selectedModel` settings, the auto-detect toggle, and manual model selection UI (`ModelPicker`, `ModelStatusCard`).
- Multi-model fallback and automatic model switching (`QuotaAlertBanner`, model routing, and switch notices).

## [2.5.0] - 2026-12-05

### Added
- Typed `GeminiError` codes (`invalid_key`, `permission_denied`, `quota`, `no_text`, `truncated`, `blocked`, `timeout`, `bad_request`, `unreadable_image`, `network`, `unknown`).
- Translated UI error messages with separate raw detail text for Gemini errors.
- Opt-in "Remember on this device" option to persist the API key in `localStorage` instead of `sessionStorage`.
- Build-time generation of `sitemap.xml` and `robots.txt` from shared metadata in `src/lib/siteMeta.ts`.
- `useDocumentMeta` hook to keep document title, description, `lang`, `dir`, and Open Graph tags aligned with the active language.
- `LanguageContext` provider for active language state and translations.
- `Intl`-based localized formatting across UI counters and exported documents.
- ESLint configuration (`typescript-eslint` + `eslint-plugin-react-hooks`).
- Prettier formatting configuration.
- Vitest V8 coverage configuration.
- Dependabot configuration.
- Cross-platform `scripts/generate-icons.mjs` script using `sharp` to generate PNG app icons from `public/favicon.svg`.
- `.gitattributes` enforcing LF line endings across text files.
- Pull-request build and test verification in `.github/workflows/deploy.yml` while keeping GitHub Pages deployment limited to `main` pushes and manual runs.

### Changed
- Reorganized `src/` into feature-based modules (`api/`, `features/`, `components/`, `hooks/`, `i18n/`, `lib/`, `styles/`).
- Self-hosted `Inter`, `Cairo`, and `JetBrains Mono` via `@fontsource` and removed external Google Fonts requests.
- Lazy-loaded `jspdf` and `html2canvas` on demand during PDF export.
- Split PDF export into `pagination`, `layout`, `render`, and `index` modules.
- Switched PDF layout to per-line breakable blocks.
- Added PDF canvas pixel-area limits (`16,000,000` px).
- Set PDF page JPEG encoding quality to `0.92`.
- Omitted `generationConfig.temperature` on Gemini 3.x requests.
- Sent lowercase `thinkingLevel: "low"` in `thinkingConfig`.
- Raised `maxOutputTokens` to `16384`.
- Placed the image part before the text prompt in Gemini generation requests.
- Recommended the newest non-preview Flash model in `selectFlashModels` when available.
- Unified active-model selection in `pickActiveModel`.
- Changed `charCount` to count Unicode graphemes.
- Added keycap and `RGI_Emoji` detection.
- Moved API key storage out of `omniscribe_settings_v6` into `omniscribe_api_key_v1` (`sessionStorage` by default) with non-secret preferences in `omniscribe_settings_v7`.
- Raised OCR canvas JPEG encoding quality to `0.92`.
- Rejected undecodable images with `unreadable_image` instead of uploading raw bytes.
- Switched the upload dropzone to a native `<label>` element.
- Revealed image-card overlays on `:focus-visible`.
- Kept collapsed FAQ panels mounted with the `hidden` attribute.
- Scoped letter-spacing and uppercase styling to LTR layouts.
- Added clipboard failure feedback.
- Expanded `prefers-reduced-motion` support.
- Replaced the single test file with per-module `*.test.ts` unit tests.

### Fixed
- Stopped batch processing immediately on fatal errors (`invalid_key`, `permission_denied`, `quota`) and reset remaining queued items to `idle`.
- Disabled per-card extraction while a batch or another single extraction runs.
- Aborted single extractions on remove, clear-all, or unmount.
- Stopped model cascades immediately on HTTP `401` and `403`.
- Continued model cascades on HTTP `404`, `429`, and `5xx`.
- Kept partial `MAX_TOKENS` output as an exportable warning.
- Synchronized `imagesRef` with React state inside `updateImages` to prevent queue-limit races during rapid uploads.
- Prevented header-only first pages in multi-page PDF exports.
- Prevented mid-line slicing in multi-page PDF exports.
- Dismissed modals only when both `mousedown` and `mouseup` occur on the backdrop.
- Reset modal state cleanly on reopen.

### Security
- Unified dev and production Content Security Policy injection in Vite.
- Restricted `connect-src` to `https://generativelanguage.googleapis.com`.
- Replaced `innerHTML` PDF templates with DOM construction (`createElement` + `textContent`).
- Added a direct-to-Google privacy notice below the upload dropzone.
- Aligned `SECURITY.md` with the `2.5.x` support table.

### Removed
- Unused `temperature` setting from `AppSettings` and persisted storage.
- `base64` image strings from React state in favor of lazy `FileReader` reads during extraction.
- Windows-only `scripts/generate-icons.ps1` script.
- Custom `scripts/coverage.mjs` runner.
- `src/lib/siteConfig.ts` barrel.

## [2.4.2]

### Fixed
- Bounded `HTTP 400` fallback to active model strategies.
- Normalized NFC/combining-mark Unicode slugs and capped filenames at 80 characters.

### Added
- Raster image MIME allowlist and `SECURITY.md` security policy.

## [2.4.1]

### Changed
- Replaced emoji counting with grapheme-based counting, raised request timeout to 60 s, and added empty-text handling.
- Added 10 MB upload guard, modal focus traps, PDF block slicing, CSP/SEO assets, and TypeScript/hook cleanup.

## [2.3.0]

### Added
- Trilingual UI (`en`, `ru`, `ar`), dark/light theme persistence, clipboard `Ctrl+V` capture, and quota notifications.

## [1.0.0 - 2.0.0]

### Added
- Initial batch queue (up to 20 images), live Gemini model discovery, in-place text editor, emoji inspector, and TXT/PDF/MD/JSON export.
