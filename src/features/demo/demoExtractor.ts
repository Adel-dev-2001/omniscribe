import type { ExtractImageResult } from '../../api/gemini/client';
import { DEMO_SAMPLES } from './samples';

export const DEMO_MODEL_ID = 'demo (sample data, no API call)';

// Sample text is ground truth drawn into the canvas image, never OCR output.
export function extractDemoResult(file: Pick<File, 'name'>): ExtractImageResult {
  const sample = DEMO_SAMPLES.find((entry) => entry.fileName === file.name);
  if (!sample) {
    throw new Error(`Unknown demo sample file: ${file.name}`);
  }
  return {
    text: sample.text,
    truncated: false,
    modelUsed: DEMO_MODEL_ID
  };
}
