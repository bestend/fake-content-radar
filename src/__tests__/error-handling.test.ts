import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  ModelLoadError,
  NetworkError,
  TextTooShortError,
  log,
  logError,
  withRetry,
  isRetryableError,
  PREFIX,
} from '../lib/errors';

describe('Error Types', () => {
  describe('ModelLoadError', () => {
    it('should create error with message and name', () => {
      const error = new ModelLoadError('Failed to load model');
      expect(error.message).toBe('Failed to load model');
      expect(error.name).toBe('ModelLoadError');
      expect(error instanceof Error).toBe(true);
    });

    it('should preserve original error as cause', () => {
      const originalError = new Error('Network timeout');
      const error = new ModelLoadError('Failed to load model', originalError);
      expect(error.cause).toBe(originalError);
    });
  });

  describe('NetworkError', () => {
    it('should create error with message and name', () => {
      const error = new NetworkError('Connection refused');
      expect(error.message).toBe('Connection refused');
      expect(error.name).toBe('NetworkError');
      expect(error instanceof Error).toBe(true);
    });

    it('should preserve original error as cause', () => {
      const originalError = new TypeError('Failed to fetch');
      const error = new NetworkError('Network request failed', originalError);
      expect(error.cause).toBe(originalError);
    });
  });

  describe('TextTooShortError', () => {
    it('should create error with message and name', () => {
      const error = new TextTooShortError('Text too short');
      expect(error.message).toBe('Text too short');
      expect(error.name).toBe('TextTooShortError');
      expect(error instanceof Error).toBe(true);
    });

    it('should include text length information', () => {
      const error = new TextTooShortError('Text too short', 50, 100);
      expect(error.actualLength).toBe(50);
      expect(error.minLength).toBe(100);
    });
  });
});

describe('Logging Utilities', () => {
  let consoleSpy: ReturnType<typeof vi.spyOn>;
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleSpy.mockRestore();
    consoleErrorSpy.mockRestore();
  });

  describe('log', () => {
    it('should log message with [FakeContentRadar] prefix', () => {
      log('Test message');
      expect(consoleSpy).toHaveBeenCalledWith('[FakeContentRadar] Test message');
    });

    it('should include additional data if provided', () => {
      const data = { key: 'value' };
      log('Test with data', data);
      expect(consoleSpy).toHaveBeenCalledWith('[FakeContentRadar] Test with data', data);
    });
  });

  describe('logError', () => {
    it('should log error with [FakeContentRadar] prefix', () => {
      logError('Error occurred');
      expect(consoleErrorSpy).toHaveBeenCalledWith('[FakeContentRadar] Error occurred', undefined);
    });

    it('should include error object if provided', () => {
      const error = new Error('Something went wrong');
      logError('Error occurred', error);
      expect(consoleErrorSpy).toHaveBeenCalledWith('[FakeContentRadar] Error occurred', error);
    });

    it('should log stack trace for Error objects', () => {
      const error = new Error('Stack trace test');
      logError('Error occurred', error);
      expect(consoleErrorSpy).toHaveBeenCalledWith('[FakeContentRadar] Error occurred', error);
    });
  });

  describe('PREFIX constant', () => {
    it('should be [FakeContentRadar]', () => {
      expect(PREFIX).toBe('[FakeContentRadar]');
    });
  });
});

describe('Retry Utility', () => {
  describe('withRetry', () => {
    it('should return result on first successful attempt', async () => {
      const fn = vi.fn().mockResolvedValue('success');
      const result = await withRetry(fn, 3, 10);
      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should retry on failure up to maxAttempts', async () => {
      const fn = vi
        .fn()
        .mockRejectedValueOnce(new Error('Fail 1'))
        .mockRejectedValueOnce(new Error('Fail 2'))
        .mockResolvedValue('success');

      const result = await withRetry(fn, 3, 10);
      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(3);
    });

    it('should throw after maxAttempts exhausted', async () => {
      const fn = vi.fn().mockRejectedValue(new Error('Always fails'));

      await expect(withRetry(fn, 3, 10)).rejects.toThrow('Always fails');
      expect(fn).toHaveBeenCalledTimes(3);
    });

    it('should use default values (3 attempts, 1000ms delay)', async () => {
      const fn = vi.fn().mockResolvedValue('success');
      await withRetry(fn);
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should wait between retries', async () => {
      const fn = vi
        .fn()
        .mockRejectedValueOnce(new Error('Fail'))
        .mockResolvedValue('success');

      const start = Date.now();
      await withRetry(fn, 2, 50);
      const elapsed = Date.now() - start;

      expect(elapsed).toBeGreaterThanOrEqual(40); // Allow some tolerance
    });

    it('should not retry for non-retryable errors', async () => {
      const fn = vi.fn().mockRejectedValue(new TextTooShortError('Too short', 50, 100));

      await expect(withRetry(fn, 3, 10)).rejects.toThrow('Too short');
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });

  describe('isRetryableError', () => {
    it('should return true for NetworkError', () => {
      expect(isRetryableError(new NetworkError('Network failed'))).toBe(true);
    });

    it('should return true for ModelLoadError', () => {
      expect(isRetryableError(new ModelLoadError('Load failed'))).toBe(true);
    });

    it('should return false for TextTooShortError', () => {
      expect(isRetryableError(new TextTooShortError('Too short'))).toBe(false);
    });

    it('should return true for generic Error', () => {
      expect(isRetryableError(new Error('Unknown error'))).toBe(true);
    });

    it('should return true for non-Error objects', () => {
      expect(isRetryableError('string error')).toBe(true);
    });
  });
});

describe('Error Handling Integration', () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it('should handle model load failure with retry and logging', async () => {
    const loadModel = vi.fn().mockRejectedValue(new ModelLoadError('WASM error'));

    try {
      await withRetry(loadModel, 3, 10);
    } catch (error) {
      logError('Model loading failed after retries', error);
    }

    expect(loadModel).toHaveBeenCalledTimes(3);
    expect(consoleErrorSpy).toHaveBeenCalled();
  });

  it('should not retry for short text errors', async () => {
    const analyze = vi.fn().mockRejectedValue(new TextTooShortError('Too short', 50, 100));

    await expect(withRetry(analyze, 3, 10)).rejects.toThrow('Too short');

    expect(analyze).toHaveBeenCalledTimes(1);
  });
});
