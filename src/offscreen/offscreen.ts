// Offscreen Document for ML Inference
// Handles Transformers.js operations that cannot run in service worker (WASM limitation)

import { classifyText } from './model-loader';

console.log('Fake Content Radar offscreen document loaded');

// Message types
interface AnalyzeTextMessage {
  type: 'ANALYZE_TEXT';
  text: string;
}

interface AnalysisResultMessage {
  type: 'ANALYSIS_RESULT';
  probability: number;
}

type Message = AnalyzeTextMessage | AnalysisResultMessage;

// Message handler
chrome.runtime.onMessage.addListener((message: any, sender, sendResponse) => {
  if (message.target !== 'offscreen') {
    return false;
  }
  
  console.log('Offscreen document received message:', message);

  if (message.type === 'ANALYZE_TEXT') {
    handleAnalyzeText(message.text)
      .then((probability) => {
        const response: AnalysisResultMessage = {
          type: 'ANALYSIS_RESULT',
          probability,
        };
        sendResponse(response);
      })
      .catch((error) => {
        console.error('Error analyzing text:', error);
        sendResponse({
          type: 'ANALYSIS_RESULT',
          probability: 0.5, // Default fallback
        });
      });

    return true; // Keep message channel open for async response
  }
});

async function handleAnalyzeText(text: string): Promise<number> {
  console.log('Analyzing text with ML model:', text.substring(0, 100));

  try {
    const probability = await classifyText(text);
    console.log('Analysis complete:', probability);
    return probability;
  } catch (error) {
    console.error('ML inference error:', error);
    return 0.5;
  }
}

console.log('Offscreen document ready for ML inference');
