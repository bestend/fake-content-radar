// Offscreen Document for ML Inference
// Handles Transformers.js operations that cannot run in service worker (WASM limitation)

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
chrome.runtime.onMessage.addListener((message: Message, sender, sendResponse) => {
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

/**
 * Analyze text for AI-generated content
 * TODO Task 5: Replace with actual Transformers.js model
 * 
 * @param text - Text to analyze
 * @returns Probability of AI-generated content (0-1)
 */
async function handleAnalyzeText(text: string): Promise<number> {
  console.log('Analyzing text (placeholder):', text.substring(0, 100));

  // TODO Task 5: Load and run Transformers.js model
  // Example implementation:
  // import { pipeline } from '@xenova/transformers';
  // const classifier = await pipeline('text-classification', 'model-name');
  // const result = await classifier(text);
  // return result[0].score;

  // Placeholder: Return mock probability
  // Simulate async processing
  await new Promise((resolve) => setTimeout(resolve, 100));

  // Mock analysis based on text length (for testing purposes)
  // Real implementation will use ML model
  const mockProbability = 0.5;

  console.log('Analysis complete (placeholder):', mockProbability);
  return mockProbability;
}

// Lifecycle logging
console.log('Offscreen document ready for ML inference');
