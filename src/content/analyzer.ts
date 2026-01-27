import { cleanText, validateLength, truncateText } from './extractor';
import { TEXT_CONFIG } from '../constants';
import type { AnalysisResult, AnalysisResponse } from '../types';

export type { AnalysisResult };

export async function analyzeContent(text: string): Promise<AnalysisResult> {
  const cleaned = cleanText(text);

  if (!validateLength(cleaned)) {
    throw new Error(`Text too short for analysis (minimum ${TEXT_CONFIG.MIN_LENGTH} characters)`);
  }

  const truncated = truncateText(cleaned, TEXT_CONFIG.MAX_LENGTH);

  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      { type: 'ANALYZE_TEXT', text: truncated },
      (response: AnalysisResponse) => {
        if (!response) {
          reject(new Error('No response from service worker'));
          return;
        }

        if (response.success && response.result) {
          resolve(response.result);
        } else {
          reject(new Error(response.error || 'Analysis failed'));
        }
      }
    );
  });
}
