// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { GeminiError } from '../../api/gemini/errors';
import { GEMINI_MODEL_NAME } from '../../api/gemini/model';
import { DEMO_MODEL_ID } from '../../features/demo/demoExtractor';
import type { ProcessedImage } from '../../types';
import { LanguageProvider } from '../../i18n/LanguageContext';
import { translations } from '../../i18n';
import { BatchControls } from '../../features/extraction/BatchControls';
import { ResultModal } from '../../features/extraction/ResultModal';
import { ConnectionStatus } from '../../features/settings/ConnectionStatus';
import { ProblemBanner } from './ProblemBanner';

afterEach(() => {
  cleanup();
});

const SAMPLE_IMAGE: ProcessedImage = {
  id: 'img-1',
  file: new File(['x'], 'a.png', { type: 'image/png' }),
  name: 'a.png',
  size: 120,
  previewUrl: 'blob:a',
  mimeType: 'image/png',
  status: 'idle',
  extractedText: '',
  timestamp: 1700000000000
};

describe('ProblemBanner', () => {
  it('shows Open settings and Try demo actions for invalid_key', () => {
    render(
      <LanguageProvider language="en">
        <ProblemBanner
          error={new GeminiError('invalid_key', { status: 401, detail: 'Bad key' })}
          onDismiss={vi.fn()}
          onOpenSettings={vi.fn()}
          onTryDemo={vi.fn()}
        />
      </LanguageProvider>
    );

    const alert = screen.getByRole('alert');
    expect(alert.className).not.toContain('fixed');
    expect(screen.getByRole('button', { name: translations.en.openSettings })).toBeTruthy();
    expect(screen.getByRole('button', { name: translations.en.tryDemoNoKey })).toBeTruthy();
    expect(screen.getByText(translations.en.technicalDetails)).toBeTruthy();
  });

  it('shows Open settings and Try demo actions for model_unavailable', () => {
    render(
      <LanguageProvider language="en">
        <ProblemBanner
          error={new GeminiError('model_unavailable', { status: 404 })}
          onDismiss={vi.fn()}
          onOpenSettings={vi.fn()}
          onTryDemo={vi.fn()}
        />
      </LanguageProvider>
    );

    expect(screen.getByRole('button', { name: translations.en.openSettings })).toBeTruthy();
    expect(screen.getByRole('button', { name: translations.en.tryDemoNoKey })).toBeTruthy();
  });

  it('shows Try demo and hides Open settings for region_unavailable, network, and timeout', () => {
    for (const code of ['region_unavailable', 'network', 'timeout'] as const) {
      render(
        <LanguageProvider language="en">
          <ProblemBanner
            error={new GeminiError(code)}
            onDismiss={vi.fn()}
            onOpenSettings={vi.fn()}
            onTryDemo={vi.fn()}
          />
        </LanguageProvider>
      );

      expect(screen.queryByRole('button', { name: translations.en.openSettings })).toBeNull();
      expect(screen.getByRole('button', { name: translations.en.tryDemoNoKey })).toBeTruthy();
      cleanup();
    }
  });

  it('hides Open settings and Try demo for bad_request while keeping Dismiss', () => {
    render(
      <LanguageProvider language="en">
        <ProblemBanner
          error={new GeminiError('bad_request', { status: 400 })}
          onDismiss={vi.fn()}
          onOpenSettings={vi.fn()}
          onTryDemo={vi.fn()}
        />
      </LanguageProvider>
    );

    expect(screen.queryByRole('button', { name: translations.en.openSettings })).toBeNull();
    expect(screen.queryByRole('button', { name: translations.en.tryDemoNoKey })).toBeNull();
    expect(screen.getAllByRole('button', { name: translations.en.dismiss }).length).toBeGreaterThan(
      0
    );
  });

  it('scrolls into view cleanly without stealing focus when mounted', () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const before = document.activeElement;

    render(
      <LanguageProvider language="en">
        <ProblemBanner
          error={new GeminiError('network')}
          onDismiss={vi.fn()}
          onOpenSettings={vi.fn()}
          onTryDemo={vi.fn()}
        />
      </LanguageProvider>
    );

    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
    expect(document.activeElement).toBe(before);
  });
});

describe('ConnectionStatus', () => {
  it('renders nothing when idle and renders aria-busy while checking', () => {
    const { container, rerender } = render(
      <LanguageProvider language="en">
        <ConnectionStatus phase="idle" problem={null} apiKey="" />
      </LanguageProvider>
    );
    expect(container.firstChild).toBeNull();

    rerender(
      <LanguageProvider language="en">
        <ConnectionStatus phase="checking" problem={null} apiKey="k" />
      </LanguageProvider>
    );
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it('shows the single model availability and quota caveat in ok state', () => {
    render(
      <LanguageProvider language="en">
        <ConnectionStatus phase="ok" problem={null} apiKey="k" />
      </LanguageProvider>
    );

    expect(screen.getByText(GEMINI_MODEL_NAME)).toBeTruthy();
    expect(screen.getByText(translations.en.modelAvailable)).toBeTruthy();
    expect(screen.getByText(translations.en.connectionOkNote)).toBeTruthy();
  });

  it('offers Try demo and Copy diagnostics in problem state', () => {
    render(
      <LanguageProvider language="en">
        <ConnectionStatus
          phase="problem"
          problem={new GeminiError('region_unavailable', { status: 400 })}
          apiKey="k"
          onTryDemo={vi.fn()}
        />
      </LanguageProvider>
    );

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByRole('button', { name: translations.en.tryDemoNoKey })).toBeTruthy();
    expect(screen.getByRole('button', { name: translations.en.copyDiagnostics })).toBeTruthy();
  });
});

describe('BatchControls status notices', () => {
  it('renders rate-limit waiting countdown with role="status"', () => {
    render(
      <LanguageProvider language="en">
        <BatchControls
          images={[SAMPLE_IMAGE]}
          isProcessingBatch
          waitingSeconds={12}
          onExtractAll={vi.fn()}
          onStopBatch={vi.fn()}
          onClearAll={vi.fn()}
          onOpenExportModal={vi.fn()}
        />
      </LanguageProvider>
    );

    const status = screen.getByRole('status');
    expect(status.textContent).toContain('12');
  });
});

describe('ResultModal accessibility and footer attribution', () => {
  it('labels the edit-mode textarea and the text view mode group', () => {
    render(
      <LanguageProvider language="en">
        <ResultModal
          image={{ ...SAMPLE_IMAGE, status: 'completed', extractedText: 'Hello world' }}
          onClose={vi.fn()}
        />
      </LanguageProvider>
    );

    expect(screen.getByRole('group', { name: translations.en.textViewModeLabel })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: translations.en.editTextTab }));
    const textarea = screen.getByLabelText(translations.en.editTextLabel);
    expect(textarea.tagName).toBe('TEXTAREA');
  });

  it.each(['en', 'ru', 'ar'] as const)(
    'shows only the localized offline demo footer in %s for demo samples',
    (lang) => {
      render(
        <LanguageProvider language={lang}>
          <ResultModal
            image={{
              ...SAMPLE_IMAGE,
              status: 'completed',
              extractedText: 'Sample',
              modelUsed: DEMO_MODEL_ID
            }}
            onClose={vi.fn()}
          />
        </LanguageProvider>
      );

      expect(screen.getByText(translations[lang].processedByDemoFooter)).toBeTruthy();
      expect(screen.queryByText(new RegExp(translations[lang].processedByFooter))).toBeNull();
    }
  );

  it('shows the Gemini footer and model ID for live extraction results', () => {
    render(
      <LanguageProvider language="en">
        <ResultModal
          image={{
            ...SAMPLE_IMAGE,
            status: 'completed',
            extractedText: 'Live',
            modelUsed: 'gemini-3.5-flash-lite'
          }}
          onClose={vi.fn()}
        />
      </LanguageProvider>
    );

    expect(
      screen.getByText(`${translations.en.processedByFooter} / gemini-3.5-flash-lite`)
    ).toBeTruthy();
  });
});
