export type SupportedLanguage = 'en' | 'ru' | 'ar';

export type ProcessingStatus = 'idle' | 'queued' | 'processing' | 'completed' | 'warning' | 'error';

export interface ImageStats {
  charCount: number;
  wordCount: number;
  emojiCount: number;
  lineCount: number;
  processingTimeMs: number;
}

export interface ProcessedImage {
  id: string;
  file: File;
  name: string;
  size: number;
  previewUrl: string;
  mimeType: string;
  status: ProcessingStatus;
  extractedText: string;
  modelUsed?: string;
  truncated?: boolean;
  errorMsg?: string;
  errorDetail?: string;
  stats?: ImageStats;
  timestamp: number;
}

export interface GoogleQuotaViolation {
  quotaId?: string;
  quotaMetric?: string;
  description?: string;
}

export interface GoogleApiErrorDetail {
  '@type'?: string;
  reason?: string;
  retryDelay?: string;
  violations?: GoogleQuotaViolation[];
}

export interface GoogleApiErrorBody {
  error?: {
    message?: string;
    status?: string;
    code?: number;
    details?: GoogleApiErrorDetail[];
  };
}

export interface GoogleGenerateContentPart {
  text?: string;
  thought?: boolean;
}

export interface GoogleGenerateContentCandidate {
  finishReason?: string;
  content?: {
    parts?: GoogleGenerateContentPart[];
  };
}

export interface GoogleGenerateContentResponse extends GoogleApiErrorBody {
  candidates?: GoogleGenerateContentCandidate[];
  promptFeedback?: {
    blockReason?: string;
  };
}

export interface ExportConfig {
  format: 'txt' | 'pdf' | 'md' | 'json';
  includeMetadata: boolean;
  includeStats: boolean;
  documentTitle: string;
  authorName: string;
}

export interface AppSettings {
  apiKey: string;
  rememberKey: boolean;
  language: SupportedLanguage;
  darkMode: boolean;
  preserveFormatting: boolean;
  extractEmojis: boolean;
}
