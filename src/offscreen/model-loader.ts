import { pipeline, env, type TextClassificationPipeline } from '@huggingface/transformers';
import { RETRY_CONFIG, MODEL_CONFIG } from '../constants';

const PREFIX = '[FakeContentRadar]';

export function calibrateScore(rawScore: number): number {
  const epsilon = 1e-7;
  const clampedScore = Math.max(epsilon, Math.min(1 - epsilon, rawScore));
  const logit = Math.log(clampedScore / (1 - clampedScore));
  const scaledLogit = logit / MODEL_CONFIG.CALIBRATION_TEMPERATURE;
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
  let lastError: unknown;

  for (let attempt = 1; attempt <= RETRY_CONFIG.MAX_ATTEMPTS; attempt++) {
    try {
      console.log(`${PREFIX} Loading model (attempt ${attempt})...`);
      const classifier = await pipeline('text-classification', MODEL_CONFIG.ID, { dtype: MODEL_CONFIG.DTYPE });
      console.log(`${PREFIX} Model loaded successfully`);
      return classifier as TextClassificationPipeline;
    } catch (error) {
      lastError = error;
      console.error(`${PREFIX} Model loading failed (attempt ${attempt}):`, error);
      if (attempt < RETRY_CONFIG.MAX_ATTEMPTS) {
        await new Promise((resolve) => setTimeout(resolve, RETRY_CONFIG.DELAY_MS));
      }
    }
  }

  throw lastError;
}

export async function loadModelWithProgress(onProgress: ProgressCallback): Promise<TextClassificationPipeline> {
  if (modelInstance) {
    return modelInstance;
  }

  let lastError: unknown;

  for (let attempt = 1; attempt <= RETRY_CONFIG.MAX_ATTEMPTS; attempt++) {
    try {
      const classifier = await pipeline('text-classification', MODEL_CONFIG.ID, {
        dtype: MODEL_CONFIG.DTYPE,
        progress_callback: onProgress,
      });
      modelInstance = classifier as TextClassificationPipeline;
      return modelInstance;
    } catch (error) {
      lastError = error;
      if (attempt < RETRY_CONFIG.MAX_ATTEMPTS) {
        await new Promise((resolve) => setTimeout(resolve, RETRY_CONFIG.DELAY_MS));
      }
    }
  }

  throw lastError;
}

export async function classifyText(text: string): Promise<number> {
  try {
    const classifier = await getModelInstance();
    const result = await classifier(text);

    if (!Array.isArray(result) || result.length === 0) {
      return 0.5;
    }

    const prediction = result[0] as { label: string; score: number };
    const rawScore = prediction.label === MODEL_CONFIG.AI_LABEL ? prediction.score : 1 - prediction.score;

    return calibrateScore(rawScore);
  } catch (error) {
    console.error(`${PREFIX} Classification error:`, error);
    return 0.5;
  }
}
