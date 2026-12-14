export interface OcrPromptOptions {
  preserveFormatting?: boolean;
  extractEmojis?: boolean;
}

export function buildOcrPrompt(options: OcrPromptOptions = {}): string {
  const directives = ['Transcribe all visible text and numbers verbatim.'];
  if (options.preserveFormatting !== false) {
    directives.push('Preserve spatial layout, indentation, Markdown tables, and line breaks.');
  }
  if (options.extractEmojis !== false) {
    directives.push('Include every visible Unicode emoji and symbol accurately.');
  }
  directives.push('Return ONLY the extracted content with zero preamble.');
  return directives.join(' ');
}
