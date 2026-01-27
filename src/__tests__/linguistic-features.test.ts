import { describe, it, expect } from 'vitest';
import {
  extractLinguisticFeatures,
  calculateLinguisticScore,
  combineScores,
} from '../lib/linguistic-features';

describe('extractLinguisticFeatures', () => {
  it('should extract features from Korean text', () => {
    const text = '안녕하세요. 오늘 날씨가 좋습니다. 산책하기 좋은 날이네요.';
    const features = extractLinguisticFeatures(text);

    expect(features).toHaveProperty('commaIncludeSentenceRate');
    expect(features).toHaveProperty('avgCommaUsageRate');
    expect(features).toHaveProperty('avgCommaRelativePosition');
    expect(features).toHaveProperty('avgSegmentLength');
    expect(features).toHaveProperty('wordDiversity');
    expect(features).toHaveProperty('sentenceLengthStd');
    expect(features).toHaveProperty('avgSentenceLength');
  });

  it('should detect commas in sentences', () => {
    const textWithCommas = '오늘은 맑고, 바람이 시원합니다. 내일도 좋겠죠, 아마도요.';
    const textWithoutCommas = '오늘은 맑습니다. 내일도 좋겠습니다.';

    const featuresWithCommas = extractLinguisticFeatures(textWithCommas);
    const featuresWithoutCommas = extractLinguisticFeatures(textWithoutCommas);

    expect(featuresWithCommas.commaIncludeSentenceRate).toBeGreaterThan(0);
    expect(featuresWithoutCommas.commaIncludeSentenceRate).toBe(0);
  });

  it('should handle empty text', () => {
    const features = extractLinguisticFeatures('');

    expect(features.commaIncludeSentenceRate).toBe(0);
    expect(features.wordDiversity).toBe(0);
    expect(features.avgSentenceLength).toBe(0);
  });

  it('should calculate word diversity', () => {
    const repetitiveText = '사과 사과 사과 사과 사과. 사과가 좋아요.';
    const diverseText = '사과 바나나 오렌지 포도 딸기. 과일이 좋아요.';

    const repetitiveFeatures = extractLinguisticFeatures(repetitiveText);
    const diverseFeatures = extractLinguisticFeatures(diverseText);

    expect(diverseFeatures.wordDiversity).toBeGreaterThan(repetitiveFeatures.wordDiversity);
  });
});

describe('calculateLinguisticScore', () => {
  it('should return score between 0 and 1', () => {
    const features = extractLinguisticFeatures('테스트 문장입니다. 여러 문장이 있습니다.');
    const score = calculateLinguisticScore(features);

    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(1);
  });

  it('should give higher score for AI-like patterns', () => {
    // AI-like: high comma rate, uniform sentences
    const aiLikeFeatures = {
      commaIncludeSentenceRate: 0.6,
      avgCommaUsageRate: 0.05,
      avgCommaRelativePosition: 0.4,
      avgSegmentLength: 10,
      posPatternDiversity: 0.3,
      wordDiversity: 0.4,
      sentenceLengthStd: 5,
      avgSentenceLength: 20,
    };

    // Human-like: low comma rate, varied sentences
    const humanLikeFeatures = {
      commaIncludeSentenceRate: 0.2,
      avgCommaUsageRate: 0.02,
      avgCommaRelativePosition: 0.5,
      avgSegmentLength: 25,
      posPatternDiversity: 0.7,
      wordDiversity: 0.6,
      sentenceLengthStd: 12,
      avgSentenceLength: 25,
    };

    const aiScore = calculateLinguisticScore(aiLikeFeatures);
    const humanScore = calculateLinguisticScore(humanLikeFeatures);

    expect(aiScore).toBeGreaterThan(humanScore);
  });
});

describe('combineScores', () => {
  it('should combine model and linguistic scores', () => {
    const modelScore = 0.8;
    const linguisticScore = 0.6;
    const combined = combineScores(modelScore, linguisticScore, 0.7);

    // 0.8 * 0.7 + 0.6 * 0.3 = 0.56 + 0.18 = 0.74
    expect(combined).toBeCloseTo(0.74);
  });

  it('should use default weight of 0.7', () => {
    const modelScore = 1.0;
    const linguisticScore = 0.0;
    const combined = combineScores(modelScore, linguisticScore);

    expect(combined).toBeCloseTo(0.7);
  });

  it('should respect custom weights', () => {
    const modelScore = 0.5;
    const linguisticScore = 0.5;
    const combined = combineScores(modelScore, linguisticScore, 0.5);

    expect(combined).toBeCloseTo(0.5);
  });
});
