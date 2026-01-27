/**
 * KatFishNet - Linguistic Feature Extraction using oktjs
 * 
 * Implements comma-based features from KatFishNet (ACL 2025) using proper morphological analysis.
 * Uses oktjs (Open Korean Text) for accurate Korean morpheme segmentation and POS tagging.
 * 
 * Reference: https://github.com/Shinwoo-Park/katfishnet
 */

import { tokenize, normalize, splitSentences, type KoreanToken } from 'oktjs';

export interface LinguisticFeatures {
  // Comma features (KatFishNet core - 94.88% AUROC)
  commaIncludeSentenceRate: number;  // Ratio of sentences containing commas
  avgCommaUsageRate: number;         // Average comma count per morpheme ratio
  avgCommaRelativePosition: number;  // Average relative position of commas (0-1)
  avgSegmentLength: number;          // Average length of comma-separated segments (in morphemes)
  
  // POS-based features
  posPatternDiversity: number;       // Diversity of POS patterns around commas
  
  // Additional features
  wordDiversity: number;             // Type-token ratio (unique morphemes / total morphemes)
  sentenceLengthStd: number;         // Standard deviation of sentence lengths (in morphemes)
  avgSentenceLength: number;         // Average sentence length in morphemes
}

/**
 * Calculate standard deviation
 */
function standardDeviation(values: number[]): number {
  if (values.length === 0) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
  return Math.sqrt(squaredDiffs.reduce((a, b) => a + b, 0) / values.length);
}

/**
 * Analyze comma features for a single sentence using morpheme tokens
 * Following KatFishNet's analyze_comma_usage() implementation
 */
function analyzeCommaInSentence(tokens: KoreanToken[]): {
  hasComma: boolean;
  commaUsageRate: number;
  avgRelativePosition: number;
  avgSegmentLength: number;
  posPatterns: string[];
} {
  // Filter out Space tokens for morpheme count (like KatFishNet)
  const morphemes = tokens.filter(t => t.pos !== 'Space');
  const morphemeCount = morphemes.length;
  
  if (morphemeCount === 0) {
    return {
      hasComma: false,
      commaUsageRate: 0,
      avgRelativePosition: 0,
      avgSegmentLength: 0,
      posPatterns: [],
    };
  }
  
  // Find comma indices in morpheme array
  const commaIndices: number[] = [];
  morphemes.forEach((token, idx) => {
    if (token.text === ',' || token.pos === 'Punctuation' && token.text.includes(',')) {
      commaIndices.push(idx);
    }
  });
  
  const numCommas = commaIndices.length;
  const hasComma = numCommas > 0;
  
  if (!hasComma) {
    return {
      hasComma: false,
      commaUsageRate: 0,
      avgRelativePosition: 0,
      avgSegmentLength: morphemeCount,  // Entire sentence is one segment
      posPatterns: [],
    };
  }
  
  // 1. Comma usage rate: commas per morpheme (KatFishNet formula)
  const commaUsageRate = numCommas / morphemeCount;
  
  // 2. Relative positions (0-1 scale)
  const relativePositions = commaIndices.map(idx => idx / morphemeCount);
  const avgRelativePosition = relativePositions.reduce((a, b) => a + b, 0) / relativePositions.length;
  
  // 3. Segment lengths (morphemes between commas)
  const segmentBoundaries = [0, ...commaIndices, morphemeCount];
  const segmentLengths: number[] = [];
  for (let i = 0; i < segmentBoundaries.length - 1; i++) {
    const start = segmentBoundaries[i]!;
    const end = segmentBoundaries[i + 1]!;
    // Exclude comma itself from segment length
    const segmentLen = end - start - (i > 0 ? 1 : 0);
    if (segmentLen > 0) {
      segmentLengths.push(segmentLen);
    }
  }
  const avgSegmentLength = segmentLengths.length > 0
    ? segmentLengths.reduce((a, b) => a + b, 0) / segmentLengths.length
    : morphemeCount;
  
  // 4. POS patterns around commas (before, after)
  const posPatterns: string[] = [];
  for (const commaIdx of commaIndices) {
    if (commaIdx > 0 && commaIdx < morphemeCount - 1) {
      const before = morphemes[commaIdx - 1]?.pos || 'None';
      const after = morphemes[commaIdx + 1]?.pos || 'None';
      posPatterns.push(`${before}-${after}`);
    }
  }
  
  return {
    hasComma,
    commaUsageRate,
    avgRelativePosition,
    avgSegmentLength,
    posPatterns,
  };
}

/**
 * Extract all linguistic features from text using oktjs morphological analysis
 * 
 * @param text - Input text to analyze
 * @returns Linguistic features for AI detection
 */
export function extractLinguisticFeatures(text: string): LinguisticFeatures {
  // Normalize text (handles typos, repeated chars like ㅋㅋㅋ)
  const normalizedText = normalize(text);
  
  // Split into sentences
  const sentences = splitSentences(normalizedText);
  
  if (sentences.length === 0) {
    return {
      commaIncludeSentenceRate: 0,
      avgCommaUsageRate: 0,
      avgCommaRelativePosition: 0.5,
      avgSegmentLength: 0,
      posPatternDiversity: 0,
      wordDiversity: 0,
      sentenceLengthStd: 0,
      avgSentenceLength: 0,
    };
  }
  
  // Tokenize each sentence and analyze
  const sentenceAnalyses: ReturnType<typeof analyzeCommaInSentence>[] = [];
  const allMorphemes: KoreanToken[] = [];
  const sentenceLengths: number[] = [];
  
  for (const sentence of sentences) {
    const tokens = tokenize(sentence.text);
    const morphemes = tokens.filter(t => t.pos !== 'Space');
    
    allMorphemes.push(...morphemes);
    sentenceLengths.push(morphemes.length);
    sentenceAnalyses.push(analyzeCommaInSentence(tokens));
  }
  
  // 1. Comma include sentence rate (KatFishNet core feature)
  const sentencesWithComma = sentenceAnalyses.filter(a => a.hasComma).length;
  const commaIncludeSentenceRate = sentencesWithComma / sentences.length;
  
  // 2. Average comma usage rate (only from sentences with commas)
  const commaRates = sentenceAnalyses.filter(a => a.hasComma).map(a => a.commaUsageRate);
  const avgCommaUsageRate = commaRates.length > 0
    ? commaRates.reduce((a, b) => a + b, 0) / commaRates.length
    : 0;
  
  // 3. Average relative position (only from sentences with commas)
  const positions = sentenceAnalyses.filter(a => a.hasComma).map(a => a.avgRelativePosition);
  const avgCommaRelativePosition = positions.length > 0
    ? positions.reduce((a, b) => a + b, 0) / positions.length
    : 0.5;  // Default to middle if no commas
  
  // 4. Average segment length
  const segmentLengths = sentenceAnalyses.map(a => a.avgSegmentLength);
  const avgSegmentLength = segmentLengths.reduce((a, b) => a + b, 0) / segmentLengths.length;
  
  // 5. POS pattern diversity around commas
  const allPosPatterns = sentenceAnalyses.flatMap(a => a.posPatterns);
  const uniquePosPatterns = new Set(allPosPatterns);
  const posPatternDiversity = allPosPatterns.length > 0
    ? uniquePosPatterns.size / allPosPatterns.length
    : 0;
  
  // 6. Word diversity (type-token ratio based on morphemes)
  const morphemeTexts = allMorphemes
    .filter(m => m.pos !== 'Punctuation' && m.pos !== 'Space')
    .map(m => m.text.toLowerCase());
  const uniqueMorphemes = new Set(morphemeTexts);
  const wordDiversity = morphemeTexts.length > 0 
    ? uniqueMorphemes.size / morphemeTexts.length 
    : 0;
  
  // 7. Sentence length statistics (in morphemes)
  const avgSentenceLength = sentenceLengths.reduce((a, b) => a + b, 0) / sentenceLengths.length;
  const sentenceLengthStd = standardDeviation(sentenceLengths);
  
  return {
    commaIncludeSentenceRate,
    avgCommaUsageRate,
    avgCommaRelativePosition,
    avgSegmentLength,
    posPatternDiversity,
    wordDiversity,
    sentenceLengthStd,
    avgSentenceLength,
  };
}

/**
 * Calculate linguistic-based AI probability score
 * 
 * Based on KatFishNet findings:
 * - AI text tends to have MORE uniform comma patterns (middle positions)
 * - AI text has LOWER word diversity (repetitive vocabulary)
 * - AI text has MORE consistent sentence lengths (lower std)
 * - AI text has LOWER POS pattern diversity around commas
 * 
 * @param features - Extracted linguistic features
 * @returns AI probability score (0-1), higher = more likely AI
 */
export function calculateLinguisticScore(features: LinguisticFeatures): number {
  // Thresholds calibrated from KatFishNet essay dataset (n=771)
  // Human: comma=0.21, wordDiv=0.57, sentStd=11.4, segLen=22.8
  // AI:    comma=0.61, wordDiv=0.48, sentStd=7.4,  segLen=14.2
  
  let score = 0.5;
  
  if (features.commaIncludeSentenceRate > 0.5) score += 0.15;
  else if (features.commaIncludeSentenceRate > 0.35) score += 0.08;
  else if (features.commaIncludeSentenceRate < 0.25) score -= 0.10;
  
  if (features.sentenceLengthStd < 8) score += 0.10;
  else if (features.sentenceLengthStd > 10) score -= 0.08;
  
  if (features.avgSegmentLength < 16) score += 0.08;
  else if (features.avgSegmentLength > 20) score -= 0.06;
  
  if (features.wordDiversity < 0.50) score += 0.08;
  else if (features.wordDiversity > 0.55) score -= 0.06;
  
  if (features.posPatternDiversity < 0.48) score += 0.06;
  else if (features.posPatternDiversity > 0.55) score -= 0.04;
  
  return Math.max(0, Math.min(1, score));
}

/**
 * Combine DeBERTa model score with linguistic features
 * 
 * @param modelScore - Score from DeBERTa model (0-1)
 * @param linguisticScore - Score from linguistic analysis (0-1)
 * @param modelWeight - Weight for model score (default 0.7)
 * @returns Combined hybrid score (0-1)
 */
export function combineScores(
  modelScore: number,
  linguisticScore: number,
  modelWeight: number = 0.7
): number {
  const linguisticWeight = 1 - modelWeight;
  return modelScore * modelWeight + linguisticScore * linguisticWeight;
}
