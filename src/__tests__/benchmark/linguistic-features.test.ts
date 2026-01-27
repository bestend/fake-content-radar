import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  extractLinguisticFeatures,
  calculateLinguisticScore,
  combineScores,
  type LinguisticFeatures,
} from '../../lib/linguistic-features';

interface KatFishSample {
  text: string;
  written_by: string;
  label: number;
  topic: string;
  index: number;
}

function loadDataset(filename: string): KatFishSample[] {
  const filepath = join(process.cwd(), 'data', filename);
  const content = readFileSync(filepath, 'utf-8');
  return content
    .trim()
    .split('\n')
    .map(line => JSON.parse(line) as KatFishSample);
}

function shuffleArray<T>(array: T[], seed: number = 42): T[] {
  const result = [...array];
  let m = result.length;
  while (m) {
    const i = Math.floor((seed = (seed * 9301 + 49297) % 233280) / 233280 * m--);
    [result[m], result[i]] = [result[i]!, result[m]!];
  }
  return result;
}

function calculateMetrics(predictions: { predicted: number; actual: number }[]) {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  
  for (const { predicted, actual } of predictions) {
    if (predicted === 1 && actual === 1) tp++;
    else if (predicted === 1 && actual === 0) fp++;
    else if (predicted === 0 && actual === 0) tn++;
    else if (predicted === 0 && actual === 1) fn++;
  }
  
  const accuracy = (tp + tn) / (tp + fp + tn + fn);
  const precision = tp / (tp + fp) || 0;
  const recall = tp / (tp + fn) || 0;
  const f1 = 2 * (precision * recall) / (precision + recall) || 0;
  
  return { accuracy, precision, recall, f1, tp, fp, tn, fn };
}

function calculateAUROC(samples: { score: number; label: number }[]): number {
  const sorted = [...samples].sort((a, b) => b.score - a.score);
  
  let positives = 0;
  let negatives = 0;
  for (const s of sorted) {
    if (s.label === 1) positives++;
    else negatives++;
  }
  
  if (positives === 0 || negatives === 0) return 0.5;
  
  let auc = 0;
  let fpCount = 0;
  
  for (const s of sorted) {
    if (s.label === 0) {
      fpCount++;
    } else {
      auc += fpCount;
    }
  }
  
  return 1 - (auc / (positives * negatives));
}

describe('KatFishNet Dataset Benchmark - Proper Train/Test Split', () => {
  const THRESHOLD = 0.55;
  
  it('should evaluate on UNSEEN test data (no data leakage)', { timeout: 120000 }, () => {
    const allSamples = loadDataset('katfish_essay.jsonl');
    const shuffled = shuffleArray(allSamples, 42);
    
    const splitIdx = Math.floor(shuffled.length * 0.8);
    const trainSamples = shuffled.slice(0, splitIdx);
    const testSamples = shuffled.slice(splitIdx);
    
    console.log(`\n=== Train/Test Split (80/20) ===`);
    console.log(`Train: ${trainSamples.length} (Human: ${trainSamples.filter(s => s.label === 0).length}, AI: ${trainSamples.filter(s => s.label === 1).length})`);
    console.log(`Test: ${testSamples.length} (Human: ${testSamples.filter(s => s.label === 0).length}, AI: ${testSamples.filter(s => s.label === 1).length})`);
    
    console.log(`\n=== Train Set Statistics (for reference only) ===`);
    const trainFeatures: { features: LinguisticFeatures; label: number }[] = [];
    for (const sample of trainSamples.slice(0, 200)) {
      try {
        const features = extractLinguisticFeatures(sample.text);
        trainFeatures.push({ features, label: sample.label });
      } catch { /* skip */ }
    }
    
    const trainHuman = trainFeatures.filter(f => f.label === 0).map(f => f.features);
    const trainAI = trainFeatures.filter(f => f.label === 1).map(f => f.features);
    
    const avg = (arr: LinguisticFeatures[], key: keyof LinguisticFeatures) =>
      arr.length > 0 ? arr.reduce((s, f) => s + f[key], 0) / arr.length : 0;
    
    console.log(`Train Human: comma=${avg(trainHuman, 'commaIncludeSentenceRate').toFixed(3)}, wordDiv=${avg(trainHuman, 'wordDiversity').toFixed(3)}, sentStd=${avg(trainHuman, 'sentenceLengthStd').toFixed(2)}`);
    console.log(`Train AI:    comma=${avg(trainAI, 'commaIncludeSentenceRate').toFixed(3)}, wordDiv=${avg(trainAI, 'wordDiversity').toFixed(3)}, sentStd=${avg(trainAI, 'sentenceLengthStd').toFixed(2)}`);
    
    console.log(`\n=== Evaluating on TEST set (UNSEEN data) ===`);
    const results: { score: number; label: number }[] = [];
    const predictions: { predicted: number; actual: number }[] = [];
    
    for (const sample of testSamples) {
      try {
        const features = extractLinguisticFeatures(sample.text);
        const score = calculateLinguisticScore(features);
        
        results.push({ score, label: sample.label });
        predictions.push({
          predicted: score >= THRESHOLD ? 1 : 0,
          actual: sample.label,
        });
      } catch { /* skip */ }
    }
    
    console.log(`Processed ${results.length}/${testSamples.length} test samples`);
    
    const metrics = calculateMetrics(predictions);
    const auroc = calculateAUROC(results);
    
    console.log('\n=== TEST SET Results (Unseen Data) ===');
    console.log(`AUROC: ${(auroc * 100).toFixed(2)}%`);
    console.log(`Accuracy: ${(metrics.accuracy * 100).toFixed(2)}%`);
    console.log(`Precision: ${(metrics.precision * 100).toFixed(2)}%`);
    console.log(`Recall: ${(metrics.recall * 100).toFixed(2)}%`);
    console.log(`F1 Score: ${(metrics.f1 * 100).toFixed(2)}%`);
    console.log(`\nConfusion Matrix:`);
    console.log(`  TP: ${metrics.tp}, FP: ${metrics.fp}`);
    console.log(`  FN: ${metrics.fn}, TN: ${metrics.tn}`);
    
    const humanScores = results.filter(r => r.label === 0).map(r => r.score);
    const aiScores = results.filter(r => r.label === 1).map(r => r.score);
    
    console.log('\n=== Score Distribution (Test Set) ===');
    console.log(`Human: min=${Math.min(...humanScores).toFixed(3)}, max=${Math.max(...humanScores).toFixed(3)}, avg=${(humanScores.reduce((a, b) => a + b, 0) / humanScores.length).toFixed(3)}`);
    console.log(`AI:    min=${Math.min(...aiScores).toFixed(3)}, max=${Math.max(...aiScores).toFixed(3)}, avg=${(aiScores.reduce((a, b) => a + b, 0) / aiScores.length).toFixed(3)}`);
    
    expect(results.length).toBeGreaterThan(0);
    expect(auroc).toBeGreaterThan(0.5);
  });
});
