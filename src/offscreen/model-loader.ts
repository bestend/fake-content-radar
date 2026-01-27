import { pipeline, env, type TextClassificationPipeline } from '@huggingface/transformers';
import { ModelLoadError, log, logError, withRetry } from '../lib/errors';

export const MODEL_ID = 'bestend/deberta-korean-ai-detect-onnx';
const MAX_RETRY_ATTEMPTS = 3;
const RETRY_DELAY_MS = 1000;

const CALIBRATION_TEMPERATURE = 1.5;

/**
 * Temperature Scaling: logit/temperature → sigmoid
 * Reduces overconfidence (99% → ~85%, 90% → ~78%)
 */
export function calibrateScore(rawScore: number): number {
  const epsilon = 1e-7;
  const clampedScore = Math.max(epsilon, Math.min(1 - epsilon, rawScore));
  const logit = Math.log(clampedScore / (1 - clampedScore));
  const scaledLogit = logit / CALIBRATION_TEMPERATURE;
  return 1 / (1 + Math.exp(-scaledLogit));
}

env.cacheDir = 'indexeddb://transformers-cache';
env.allowRemoteModels = true;
env.allowLocalModels = true;
if (env.backends?.onnx?.wasm) {
  env.backends.onnx.wasm.wasmPaths = chrome.runtime.getURL('dist/');
}

type ProgressInfo = { status: string; progress?: number; name?: string };
export type ProgressCallback = (progress: ProgressInfo) => void;

let modelInstance: TextClassificationPipeline | null = null;
let loadingPromise: Promise<TextClassificationPipeline> | null = null;

export function isModelLoaded(): boolean {
  return modelInstance !== null;
}

export function resetModel(): void {
  modelInstance = null;
  loadingPromise = null;
}

export async function getModelInstance(): Promise<TextClassificationPipeline> {
  if (modelInstance) {
    return modelInstance;
  }

  if (loadingPromise) {
    return loadingPromise;
  }

  loadingPromise = loadModelWithRetry();
  try {
    modelInstance = await loadingPromise;
    return modelInstance;
  } catch (error) {
    loadingPromise = null;
    throw error;
  }
}

async function loadModelWithRetry(): Promise<TextClassificationPipeline> {
  return withRetry(
    async () => {
      log('Loading model...');
      try {
        const classifier = await pipeline('text-classification', MODEL_ID, {
          dtype: 'q8',
        });
        log('Model loaded successfully');
        return classifier as TextClassificationPipeline;
      } catch (error) {
        const modelError = new ModelLoadError('Failed to load model', error instanceof Error ? error : undefined);
        logError('Model loading failed', error);
        throw modelError;
      }
    },
    MAX_RETRY_ATTEMPTS,
    RETRY_DELAY_MS
  );
}

export async function loadModelWithProgress(
  onProgress: ProgressCallback
): Promise<TextClassificationPipeline> {
  if (modelInstance) {
    return modelInstance;
  }

  return withRetry(
    async () => {
      log('Loading model with progress...');
      try {
        const classifier = await pipeline('text-classification', MODEL_ID, {
          dtype: 'q8',
          progress_callback: onProgress,
        });
        log('Model loaded successfully');
        modelInstance = classifier as TextClassificationPipeline;
        return modelInstance;
      } catch (error) {
        const modelError = new ModelLoadError('Failed to load model', error instanceof Error ? error : undefined);
        logError('Model loading failed', error);
        throw modelError;
      }
    },
    MAX_RETRY_ATTEMPTS,
    RETRY_DELAY_MS
  );
}

export async function classifyText(text: string): Promise<number> {
  try {
    const classifier = await getModelInstance();
    const result = await classifier(text);

    if (!Array.isArray(result) || result.length === 0) {
      log('Empty result from classifier, returning default 0.5');
      return 0.5;
    }

    const prediction = result[0] as { label: string; score: number };
    const rawScore = prediction.label === 'LABEL_1' 
      ? prediction.score 
      : 1 - prediction.score;

    return calibrateScore(rawScore);
  } catch (error) {
    logError('Classification error', error);
    return 0.5;
  }
}
