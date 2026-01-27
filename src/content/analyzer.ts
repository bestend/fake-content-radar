// Analysis Coordination Module
// Handles text analysis by coordinating with service worker and offscreen document

import { cleanText, validateLength, truncateText } from './extractor';

/**
 * Analysis result from ML model
 */
export interface AnalysisResult {
  score: number;  // Probability of AI-generated content (0-1)
  isAI: boolean;  // Whether content is classified as AI-generated
}

/**
 * Analyze text content for AI generation probability
 * Cleans, validates, truncates, and sends to service worker for ML inference
 * @param text - Raw text to analyze
 * @returns Analysis result with score and classification
 * @throws Error if text is too short or analysis fails
 */
export async function analyzeContent(text: string): Promise<AnalysisResult> {
  // Clean text first
  const cleaned = cleanText(text);

  // Validate minimum length
  if (!validateLength(cleaned)) {
    throw new Error('Text too short for analysis (minimum 100 characters)');
  }

  // Truncate to maximum length (512 tokens ≈ 2000 chars)
  const truncated = truncateText(cleaned, 2000);

  // Send to service worker for analysis
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      {
        type: 'ANALYZE_TEXT',
        text: truncated,
      },
      (response) => {
        if (!response) {
          reject(new Error('No response from service worker'));
          return;
        }

        if (response.success) {
          resolve(response.result);
        } else {
          reject(new Error(response.error || 'Analysis failed'));
        }
      }
    );
  });
}
