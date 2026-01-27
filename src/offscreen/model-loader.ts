import { pipeline, env, type TextClassificationPipeline } from '@huggingface/transformers';

export const MODEL_ID = 'hyun5ooo/deberta-v3-base-korean-ai-detect';

env.cacheDir = 'indexeddb://transformers-cache';
env.allowRemoteModels = true;
env.allowLocalModels = true;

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

  loadingPromise = loadModel();
  try {
    modelInstance = await loadingPromise;
    return modelInstance;
  } catch (error) {
    loadingPromise = null;
    throw error;
  }
}

async function loadModel(): Promise<TextClassificationPipeline> {
  const classifier = await pipeline('text-classification', MODEL_ID, {
    dtype: 'q8',
  });
  return classifier as TextClassificationPipeline;
}

export async function loadModelWithProgress(
  onProgress: ProgressCallback
): Promise<TextClassificationPipeline> {
  if (modelInstance) {
    return modelInstance;
  }

  const classifier = await pipeline('text-classification', MODEL_ID, {
    dtype: 'q8',
    progress_callback: onProgress,
  });

  modelInstance = classifier as TextClassificationPipeline;
  return modelInstance;
}

export async function classifyText(text: string): Promise<number> {
  try {
    const classifier = await getModelInstance();
    const result = await classifier(text);

    if (!Array.isArray(result) || result.length === 0) {
      return 0.5;
    }

    const prediction = result[0] as { label: string; score: number };

    if (prediction.label === 'LABEL_1') {
      return prediction.score;
    }
    return 1 - prediction.score;
  } catch (error) {
    console.error('Classification error:', error);
    return 0.5;
  }
}
