export const BADGE_ID = 'fake-content-radar-badge';

export const MODEL_CONFIG = {
  ID: 'bestend/deberta-korean-ai-detect-onnx',
  DTYPE: 'q8' as const,
  CALIBRATION_TEMPERATURE: 1.5,
  AI_LABEL: 'LABEL_1',
} as const;

export const TEXT_CONFIG = {
  MIN_LENGTH: 100,
  MAX_LENGTH: 2000,
} as const;

export const THRESHOLD = {
  DEFAULT: 0.8,
  SHORT_TEXT: 0.85,
  MEDIUM_TEXT: 0.80,
  LONG_TEXT: 0.75,
  SHORT_TEXT_LIMIT: 300,
  MEDIUM_TEXT_LIMIT: 1000,
} as const;

export const SCORE_DISPLAY = {
  HIGH_CONFIDENCE: { threshold: 0.9, color: '#dc2626', label: 'AI 확신' },
  MEDIUM_CONFIDENCE: { threshold: 0.7, color: '#f97316', label: 'AI 의심' },
  UNCERTAIN: { threshold: 0.5, color: '#eab308', label: '불확실' },
  HUMAN: { threshold: 0, color: '#22c55e', label: '인간' },
} as const;

export const HYBRID_SCORE = {
  MODEL_WEIGHT: 0.7,
  LINGUISTIC_WEIGHT: 0.3,
} as const;

export const RETRY_CONFIG = {
  MAX_ATTEMPTS: 3,
  DELAY_MS: 1000,
} as const;

export const OFFSCREEN_DOCUMENT_PATH = 'dist/offscreen.html';

export const DEBOUNCE_MS = 500;
