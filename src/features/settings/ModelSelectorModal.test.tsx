// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import type { AppSettings } from '../../types';
import { checkConnection } from '../../api/gemini/connection';
import { GEMINI_MODEL_NAME } from '../../api/gemini/model';
import { LanguageProvider } from '../../i18n/LanguageContext';
import { translations } from '../../i18n';
import { ModelSelectorModal } from './ModelSelectorModal';

vi.mock('../../api/gemini/connection', () => ({
  checkConnection: vi.fn()
}));

const EMPTY_SETTINGS: AppSettings = {
  apiKey: '',
  rememberKey: false,
  language: 'en',
  darkMode: true,
  preserveFormatting: true,
  extractEmojis: true
};

const PLAUSIBLE_KEY = 'valid-test-api-key-12345678';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderModal() {
  return render(
    <LanguageProvider language="en">
      <ModelSelectorModal
        settings={EMPTY_SETTINGS}
        isOpen
        onClose={vi.fn()}
        onUpdateSettings={vi.fn()}
        onTryDemo={vi.fn()}
      />
    </LanguageProvider>
  );
}

describe('ModelSelectorModal connection check triggers', () => {
  it('does not call checkConnection while typing a partial or full key', () => {
    vi.useFakeTimers();
    try {
      const checkMock = vi.mocked(checkConnection);
      renderModal();
      const input = screen.getByLabelText(translations.en.apiKeyLabel);

      fireEvent.change(input, { target: { value: 'partial-key' } });
      vi.advanceTimersByTime(2000);
      fireEvent.change(input, { target: { value: PLAUSIBLE_KEY } });
      vi.advanceTimersByTime(2000);

      expect(checkMock).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('prevents native double-paste and calls checkConnection once when a plausible key is pasted', async () => {
    const checkMock = vi.mocked(checkConnection);
    checkMock.mockResolvedValue({ available: true });
    renderModal();
    const input = screen.getByLabelText<HTMLInputElement>(translations.en.apiKeyLabel);

    const notPrevented = fireEvent.paste(input, {
      clipboardData: { getData: () => PLAUSIBLE_KEY }
    });

    expect(notPrevented).toBe(false);
    expect(input.value).toBe(PLAUSIBLE_KEY);
    await waitFor(() => {
      expect(checkMock).toHaveBeenCalledTimes(1);
    });
    expect(checkMock).toHaveBeenCalledWith(PLAUSIBLE_KEY, expect.any(Object));
    expect(
      screen.getByText(new RegExp(`${translations.en.modelCardTitle}: ${GEMINI_MODEL_NAME}`))
    ).toBeTruthy();
  });

  it('calls checkConnection once on blur for a plausible unchecked key and skips repeat blur', async () => {
    const checkMock = vi.mocked(checkConnection);
    checkMock.mockResolvedValue({ available: true });
    renderModal();
    const input = screen.getByLabelText(translations.en.apiKeyLabel);

    fireEvent.change(input, { target: { value: PLAUSIBLE_KEY } });
    expect(checkMock).not.toHaveBeenCalled();

    fireEvent.blur(input);
    await waitFor(() => {
      expect(checkMock).toHaveBeenCalledTimes(1);
    });

    fireEvent.blur(input);
    expect(checkMock).toHaveBeenCalledTimes(1);
  });

  it('does not start a blur check when focus moves to the modal Save or Close buttons', () => {
    const checkMock = vi.mocked(checkConnection);
    renderModal();
    const input = screen.getByLabelText(translations.en.apiKeyLabel);
    const saveBtn = screen.getByRole('button', { name: translations.en.saveSettingsBtn });
    const closeBtns = screen.getAllByRole('button', { name: translations.en.closeBtn });

    fireEvent.change(input, { target: { value: PLAUSIBLE_KEY } });

    fireEvent.blur(input, { relatedTarget: saveBtn });
    for (const closeBtn of closeBtns) {
      fireEvent.blur(input, { relatedTarget: closeBtn });
    }

    expect(checkMock).not.toHaveBeenCalled();
  });
});
