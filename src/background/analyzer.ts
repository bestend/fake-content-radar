import { THRESHOLD, HYBRID_SCORE } from '../constants';
import type { AnalysisResult, AnalysisResultMessage } from '../types';
import {
  extractLinguisticFeatures,
  calculateLinguisticScore,
  combineScores,
} from '../lib/linguistic-features';
import { setupOffscreenDocument } from './offscreen-manager';

function getDynamicThreshold(textLength: number): number {
  if (textLength < THRESHOLD.SHORT_TEXT_LIMIT) return THRESHOLD.SHORT_TEXT;
  if (textLength < THRESHOLD.MEDIUM_TEXT_LIMIT) return THRESHOLD.MEDIUM_TEXT;
  return THRESHOLD.LONG_TEXT;
}

export async function analyzeText(text: string): Promise<AnalysisResult> {
  let linguisticScore = 0.5;
  try {
    const features = extractLinguisticFeatures(text);
    linguisticScore = calculateLinguisticScore(features);
  } catch {
    console.warn('[FakeContentRadar] Linguistic analysis failed, using default');
  }

  await setupOffscreenDocument();

  const response = await chrome.runtime.sendMessage({
    target: 'offscreen',
    type: 'ANALYZE_TEXT',
    text,
  }) as AnalysisResultMessage | undefined;

  if (response?.type === 'ANALYSIS_RESULT') {
    const modelScore = response.probability;
    const hybridScore = combineScores(modelScore, linguisticScore, HYBRID_SCORE.MODEL_WEIGHT);
    const threshold = getDynamicThreshold(text.length);

    return {
      score: hybridScore,
      isAI: hybridScore >= threshold,
      modelScore,
      linguisticScore,
    };
  }

  return {
    score: linguisticScore,
    isAI: linguisticScore >= 0.7,
    linguisticScore,
  };
}
