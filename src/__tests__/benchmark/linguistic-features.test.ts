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
  label: number;  // 0 = human, 1 = AI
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

describe('KatFishNet Dataset Benchmark - Linguistic Features', () => {
  const THRESHOLD = 0.55;  // Threshold for binary classification
  
  it('should evaluate linguistic features on essay dataset', () => {
    const samples = loadDataset('katfish_essay.jsonl');
    console.log(`\nLoaded ${samples.length} samples from essay dataset`);
    
    const humanSamples = samples.filter(s => s.label === 0);
    const aiSamples = samples.filter(s => s.label === 1);
    console.log(`Human: ${humanSamples.length}, AI: ${aiSamples.length}`);
    
    const results: { score: number; label: number; features: LinguisticFeatures }[] = [];
    const predictions: { predicted: number; actual: number }[] = [];
    
    let processedCount = 0;
    const sampleSize = Math.min(samples.length, 200);  // Limit for faster testing
    const testSamples = samples.slice(0, sampleSize);
    
    for (const sample of testSamples) {
      try {
        const features = extractLinguisticFeatures(sample.text);
        const score = calculateLinguisticScore(features);
        
        results.push({ score, label: sample.label, features });
        predictions.push({
          predicted: score >= THRESHOLD ? 1 : 0,
          actual: sample.label,
        });
        
        processedCount++;
        if (processedCount % 50 === 0) {
          console.log(`Processed ${processedCount}/${sampleSize} samples...`);
        }
      } catch (error) {
        console.warn(`Failed to process sample ${sample.index}:`, error);
      }
    }
    
    console.log(`\nProcessed ${processedCount} samples successfully`);
    
    // Calculate metrics
    const metrics = calculateMetrics(predictions);
    const auroc = calculateAUROC(results);
    
    console.log('\n=== Linguistic Features Only ===');
    console.log(`AUROC: ${(auroc * 100).toFixed(2)}%`);
    console.log(`Accuracy: ${(metrics.accuracy * 100).toFixed(2)}%`);
    console.log(`Precision: ${(metrics.precision * 100).toFixed(2)}%`);
    console.log(`Recall: ${(metrics.recall * 100).toFixed(2)}%`);
    console.log(`F1 Score: ${(metrics.f1 * 100).toFixed(2)}%`);
    console.log(`\nConfusion Matrix:`);
    console.log(`  TP: ${metrics.tp}, FP: ${metrics.fp}`);
    console.log(`  FN: ${metrics.fn}, TN: ${metrics.tn}`);
    
    // Feature statistics
    const humanFeatures = results.filter(r => r.label === 0).map(r => r.features);
    const aiFeatures = results.filter(r => r.label === 1).map(r => r.features);
    
    if (humanFeatures.length > 0 && aiFeatures.length > 0) {
      console.log('\n=== Feature Comparison ===');
      
      const avgFeature = (features: LinguisticFeatures[], key: keyof LinguisticFeatures) =>
        features.reduce((sum, f) => sum + f[key], 0) / features.length;
      
      const featureKeys: (keyof LinguisticFeatures)[] = [
        'commaIncludeSentenceRate',
        'avgCommaUsageRate',
        'avgCommaRelativePosition',
        'avgSegmentLength',
        'posPatternDiversity',
        'wordDiversity',
        'sentenceLengthStd',
        'avgSentenceLength',
      ];
      
      console.log('\nFeature               | Human Avg | AI Avg    | Diff');
      console.log('----------------------|-----------|-----------|------');
      
      for (const key of featureKeys) {
        const humanAvg = avgFeature(humanFeatures, key);
        const aiAvg = avgFeature(aiFeatures, key);
        const diff = aiAvg - humanAvg;
        console.log(
          `${key.padEnd(22)}| ${humanAvg.toFixed(4).padStart(9)} | ${aiAvg.toFixed(4).padStart(9)} | ${diff >= 0 ? '+' : ''}${diff.toFixed(4)}`
        );
      }
    }
    
    // Score distributions
    const humanScores = results.filter(r => r.label === 0).map(r => r.score);
    const aiScores = results.filter(r => r.label === 1).map(r => r.score);
    
    console.log('\n=== Score Distribution ===');
    console.log(`Human scores: min=${Math.min(...humanScores).toFixed(3)}, max=${Math.max(...humanScores).toFixed(3)}, avg=${(humanScores.reduce((a, b) => a + b, 0) / humanScores.length).toFixed(3)}`);
    console.log(`AI scores: min=${Math.min(...aiScores).toFixed(3)}, max=${Math.max(...aiScores).toFixed(3)}, avg=${(aiScores.reduce((a, b) => a + b, 0) / aiScores.length).toFixed(3)}`);
    
    expect(processedCount).toBeGreaterThan(0);
    expect(auroc).toBeGreaterThan(0.5);  // Better than random
  });
  
  it('should test hybrid scoring (simulated model + linguistic)', () => {
    const samples = loadDataset('katfish_essay.jsonl');
    const sampleSize = Math.min(samples.length, 100);
    const testSamples = samples.slice(0, sampleSize);
    
    console.log(`\n=== Hybrid Scoring Test (${sampleSize} samples) ===`);
    
    const results: { hybridScore: number; linguisticScore: number; label: number }[] = [];
    
    for (const sample of testSamples) {
      try {
        const features = extractLinguisticFeatures(sample.text);
        const linguisticScore = calculateLinguisticScore(features);
        
        // Simulate a hypothetical model score (using label + noise for testing)
        // In real scenario, this would come from DeBERTa model
        const simulatedModelScore = sample.label === 1 
          ? 0.6 + Math.random() * 0.3  // AI: 0.6-0.9
          : 0.2 + Math.random() * 0.4; // Human: 0.2-0.6
        
        const hybridScore = combineScores(simulatedModelScore, linguisticScore, 0.7);
        
        results.push({
          hybridScore,
          linguisticScore,
          label: sample.label,
        });
      } catch {
        // Skip failed samples
      }
    }
    
    // Calculate AUROC for linguistic only vs hybrid
    const linguisticAUROC = calculateAUROC(
      results.map(r => ({ score: r.linguisticScore, label: r.label }))
    );
    const hybridAUROC = calculateAUROC(
      results.map(r => ({ score: r.hybridScore, label: r.label }))
    );
    
    console.log(`Linguistic-only AUROC: ${(linguisticAUROC * 100).toFixed(2)}%`);
    console.log(`Hybrid (70/30) AUROC: ${(hybridAUROC * 100).toFixed(2)}%`);
    
    expect(results.length).toBeGreaterThan(0);
  });
});
