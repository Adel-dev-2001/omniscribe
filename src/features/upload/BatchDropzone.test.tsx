// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import type { ProcessedImage } from '../../types';
import { LanguageProvider } from '../../i18n/LanguageContext';
import { translations } from '../../i18n';
import { BatchDropzone } from './BatchDropzone';

afterEach(() => {
  cleanup();
});

const SAMPLE_IMAGE: ProcessedImage = {
  id: 'img-1',
  file: new File(['x'], 'photo.png', { type: 'image/png' }),
  name: 'photo.png',
  size: 100,
  previewUrl: 'blob:photo',
  mimeType: 'image/png',
  status: 'idle',
  extractedText: '',
  timestamp: 1700000000000
};

describe('BatchDropzone', () => {
  it('ignores a non-image file and shows the unsupported warning', () => {
    const onAddImages = vi.fn();
    const { container } = render(
      <LanguageProvider language="en">
        <BatchDropzone images={[]} onAddImages={onAddImages} />
      </LanguageProvider>
    );

    const input = container.querySelector<HTMLInputElement>('input[type="file"]');
    expect(input).not.toBeNull();

    const textFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    fireEvent.change(input!, { target: { files: [textFile] } });

    expect(onAddImages).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toContain(translations.en.fileReadErrorWarning);
  });

  it('shows the demo button only when the queue is empty and demo mode is off', () => {
    const { rerender } = render(
      <LanguageProvider language="en">
        <BatchDropzone images={[]} onAddImages={vi.fn()} onTryDemo={vi.fn()} />
      </LanguageProvider>
    );

    expect(screen.getByRole('button', { name: translations.en.demoTryButton })).toBeTruthy();

    rerender(
      <LanguageProvider language="en">
        <BatchDropzone images={[SAMPLE_IMAGE]} onAddImages={vi.fn()} onTryDemo={vi.fn()} />
      </LanguageProvider>
    );

    expect(screen.queryByRole('button', { name: translations.en.demoTryButton })).toBeNull();
  });

  it('renders the demo banner and omits the file input in demo mode', () => {
    const { container } = render(
      <LanguageProvider language="en">
        <BatchDropzone
          images={[SAMPLE_IMAGE]}
          onAddImages={vi.fn()}
          isDemo
          onTryDemo={vi.fn()}
          onExitDemo={vi.fn()}
        />
      </LanguageProvider>
    );

    expect(screen.getByRole('status').textContent).toContain(translations.en.demoBannerBody);
    expect(screen.getByRole('button', { name: translations.en.demoExitButton })).toBeTruthy();
    expect(container.querySelector('input[type="file"]')).toBeNull();
  });
});
