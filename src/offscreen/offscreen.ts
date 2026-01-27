import { classifyText } from './model-loader';
import type { AnalyzeTextMessage, AnalysisResultMessage } from '../types';

const PREFIX = '[FakeContentRadar]';

console.log(`${PREFIX} Offscreen document loaded`);

chrome.runtime.onMessage.addListener((message: AnalyzeTextMessage & { target?: string }, _sender, sendResponse) => {
  if (message.target !== 'offscreen') {
    return false;
  }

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
        console.error(`${PREFIX} Error analyzing text:`, error);
        sendResponse({ type: 'ANALYSIS_RESULT', probability: 0.5 });
      });

    return true;
  }

  return false;
});

async function handleAnalyzeText(text: string): Promise<number> {
  try {
    const probability = await classifyText(text);
    return probability;
  } catch (error) {
    console.error(`${PREFIX} ML inference error:`, error);
    return 0.5;
  }
}

console.log(`${PREFIX} Offscreen document ready`);
