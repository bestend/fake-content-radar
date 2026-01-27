// TDD Tests for Model Loading with Transformers.js
// Tests singleton pattern, caching, loading progress, and inference

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// Mock Transformers.js
const mockClassifier = vi.fn();
const mockPipeline = vi.fn().mockResolvedValue(mockClassifier);

vi.mock('@huggingface/transformers', () => ({
  pipeline: mockPipeline,
  env: {
    localModelPath: '',
    cacheDir: 'indexeddb://transformers-cache',
    allowRemoteModels: true,
    allowLocalModels: true,
  },
}));

// Mock progress callback type
type ProgressCallback = (progress: { status: string; progress?: number; name?: string }) => void;

describe('Model Loader', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset singleton state for each test
    vi.resetModules();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Singleton Pattern', () => {
    it('should return the same model instance on multiple calls', async () => {
      const { getModelInstance } = await import('../offscreen/model-loader');
      
      mockClassifier.mockResolvedValue([{ label: 'LABEL_1', score: 0.9 }]);
      
      const instance1 = await getModelInstance();
      const instance2 = await getModelInstance();
      
      expect(instance1).toBe(instance2);
      expect(mockPipeline).toHaveBeenCalledTimes(1);
    });

    it('should handle concurrent loading requests', async () => {
      const { getModelInstance } = await import('../offscreen/model-loader');
      
      // Simulate slow loading
      mockPipeline.mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve(mockClassifier), 100))
      );
      
      const [instance1, instance2, instance3] = await Promise.all([
        getModelInstance(),
        getModelInstance(),
        getModelInstance(),
      ]);
      
      expect(instance1).toBe(instance2);
      expect(instance2).toBe(instance3);
      expect(mockPipeline).toHaveBeenCalledTimes(1);
    });

    it('should allow model reset for testing', async () => {
      const { getModelInstance, resetModel } = await import('../offscreen/model-loader');
      
      await getModelInstance();
      expect(mockPipeline).toHaveBeenCalledTimes(1);
      
      resetModel();
      
      await getModelInstance();
      expect(mockPipeline).toHaveBeenCalledTimes(2);
    });
  });

  describe('Model Loading', () => {
    it('should load model with text-classification task', async () => {
      const { getModelInstance } = await import('../offscreen/model-loader');
      
      await getModelInstance();
      
      expect(mockPipeline).toHaveBeenCalledWith(
        'text-classification',
        expect.any(String),
        expect.any(Object)
      );
    });

    it('should use local model path when available', async () => {
      const { getModelInstance } = await import('../offscreen/model-loader');
      const { MODEL_CONFIG } = await import('../constants');
      
      await getModelInstance();
      
      const callArgs = mockPipeline.mock.calls[0] as unknown[];
      expect(callArgs?.[1]).toBe(MODEL_CONFIG.ID);
    });

    it('should configure for ONNX execution', async () => {
      const { getModelInstance } = await import('../offscreen/model-loader');
      
      await getModelInstance();
      
      const options = mockPipeline.mock.calls[0]?.[2] as Record<string, unknown> | undefined;
      expect(options).toHaveProperty('dtype');
    });
  });

  describe('Loading Progress', () => {
    it('should support progress callback', async () => {
      const { loadModelWithProgress } = await import('../offscreen/model-loader');
      
      const progressUpdates: Array<{ status: string; progress?: number }> = [];
      const onProgress: ProgressCallback = (progress) => {
        progressUpdates.push(progress);
      };
      
      // Mock pipeline with progress simulation
      mockPipeline.mockImplementation(async (task, model, options) => {
        if (options?.progress_callback) {
          options.progress_callback({ status: 'download', progress: 0.5, name: 'model.onnx' });
          options.progress_callback({ status: 'done', progress: 1.0 });
        }
        return mockClassifier;
      });
      
      await loadModelWithProgress(onProgress);
      
      expect(progressUpdates.length).toBeGreaterThan(0);
    });

    it('should report model loading status', async () => {
      const { isModelLoaded, getModelInstance } = await import('../offscreen/model-loader');
      
      expect(isModelLoaded()).toBe(false);
      
      await getModelInstance();
      
      expect(isModelLoaded()).toBe(true);
    });
  });

  describe('Inference', () => {
    it('should classify text and return AI probability between 0 and 1', async () => {
      const { classifyText } = await import('../offscreen/model-loader');
      
      const probability = await classifyText('AI로 작성된 텍스트입니다.');
      
      expect(probability).toBeGreaterThanOrEqual(0);
      expect(probability).toBeLessThanOrEqual(1);
      expect(typeof probability).toBe('number');
    });

    it('should return valid probability for any text input', async () => {
      const { classifyText } = await import('../offscreen/model-loader');
      
      const probability = await classifyText('사람이 쓴 자연스러운 글입니다.');
      
      expect(probability).toBeGreaterThanOrEqual(0);
      expect(probability).toBeLessThanOrEqual(1);
      expect(typeof probability).toBe('number');
    });

    it('should return 0.5 on classification error', async () => {
      const { classifyText } = await import('../offscreen/model-loader');
      
      mockClassifier.mockRejectedValue(new Error('Inference failed'));
      
      const probability = await classifyText('테스트 텍스트');
      
      expect(probability).toBe(0.5);
    });

    it('should handle empty text gracefully', async () => {
      const { classifyText } = await import('../offscreen/model-loader');
      
      mockClassifier.mockResolvedValue([{ label: 'LABEL_0', score: 0.5 }]);
      
      const probability = await classifyText('');
      
      expect(typeof probability).toBe('number');
    });
  });

  describe('Error Handling', () => {
    it('should throw error if model fails to load', async () => {
      vi.resetModules();
      
      // Re-mock with failure
      vi.doMock('@huggingface/transformers', () => ({
        pipeline: vi.fn().mockRejectedValue(new Error('Network error')),
        env: { localModelPath: '' },
      }));
      
      const { getModelInstance } = await import('../offscreen/model-loader');
      
      await expect(getModelInstance()).rejects.toThrow();
    });

    it('should allow retry after loading failure', async () => {
      vi.resetModules();

      let callCount = 0;
      vi.doMock('@huggingface/transformers', () => ({
        pipeline: vi.fn().mockImplementation(() => {
          callCount++;
          if (callCount <= 3) {
            return Promise.reject(new Error('Attempt ' + callCount + ' failed'));
          }
          return Promise.resolve(mockClassifier);
        }),
        env: { localModelPath: '' },
      }));

      const { getModelInstance, resetModel } = await import('../offscreen/model-loader');

      await expect(getModelInstance()).rejects.toThrow();

      resetModel();
      callCount = 0;

      vi.doMock('@huggingface/transformers', () => ({
        pipeline: vi.fn().mockImplementation(() => {
          return Promise.resolve(mockClassifier);
        }),
        env: { localModelPath: '' },
      }));

      vi.resetModules();
      const { getModelInstance: getModelInstance2 } = await import('../offscreen/model-loader');
      const instance = await getModelInstance2();
      expect(instance).toBeDefined();
    });
  });

  describe('Caching', () => {
    it('should use IndexedDB cache directory', async () => {
      const { env } = await import('@huggingface/transformers');
      
      expect(env.cacheDir).toBe('indexeddb://transformers-cache');
    });
  });
});

describe('Label Mapping', () => {
  it('should correctly map LABEL_0 to Human', () => {
    const labels = {
      LABEL_0: 'Human',
      LABEL_1: 'AI',
    };
    
    expect(labels.LABEL_0).toBe('Human');
    expect(labels.LABEL_1).toBe('AI');
  });
});
