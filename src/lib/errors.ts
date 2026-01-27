import { TEXT_CONFIG, RETRY_CONFIG } from '../constants';

const PREFIX = '[FakeContentRadar]';

export class ModelLoadError extends Error {
  constructor(message: string, cause?: Error) {
    super(message);
    this.name = 'ModelLoadError';
    this.cause = cause;
  }
}

export class NetworkError extends Error {
  constructor(message: string, cause?: Error) {
    super(message);
    this.name = 'NetworkError';
    this.cause = cause;
  }
}

export class TextTooShortError extends Error {
  actualLength?: number;
  minLength?: number;

  constructor(message: string, actualLength?: number, minLength: number = TEXT_CONFIG.MIN_LENGTH) {
    super(message);
    this.name = 'TextTooShortError';
    this.actualLength = actualLength;
    this.minLength = minLength;
  }
}

export function log(message: string, data?: unknown): void {
  if (data !== undefined) {
    console.log(`${PREFIX} ${message}`, data);
  } else {
    console.log(`${PREFIX} ${message}`);
  }
}

export function logError(message: string, error?: unknown): void {
  console.error(`${PREFIX} ${message}`, error);
}

export function isRetryableError(error: unknown): boolean {
  if (error instanceof TextTooShortError) {
    return false;
  }
  return true;
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  maxAttempts: number = RETRY_CONFIG.MAX_ATTEMPTS,
  delayMs: number = RETRY_CONFIG.DELAY_MS
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      if (!isRetryableError(error)) {
        throw error;
      }

      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }

  throw lastError;
}
