// Content Script for Fake Content Radar Chrome Extension
// Runs on target blog/news sites to extract and analyze content

console.log('Fake Content Radar content script loaded');

// Check if extension is enabled
async function isExtensionEnabled(): Promise<boolean> {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, (response) => {
      if (response?.success) {
        resolve(response.settings.enabled);
      } else {
        resolve(true); // Default to enabled
      }
    });
  });
}

// Extract main content from the page
function extractMainContent(): string | null {
  // Common selectors for Korean blog platforms
  const selectors = [
    // Medium
    'article',
    // Tistory
    '.article-view',
    '.entry-content',
    // Naver Blog
    '#postViewArea',
    '.se-main-container',
    // Naver Cafe
    '.ArticleContentBox',
    // Velog
    '.atom-one',
    // Brunch (Kakao)
    '.wrap_body',
    // WordPress
    '.entry-content',
    '.post-content',
  ];

  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element) {
      return element.textContent?.trim() || null;
    }
  }

  // Fallback: try to find main content
  const main = document.querySelector('main');
  if (main) {
    return main.textContent?.trim() || null;
  }

  return null;
}

// Analyze content and display results
async function analyzeContent() {
  const enabled = await isExtensionEnabled();
  if (!enabled) {
    console.log('Extension is disabled');
    return;
  }

  const content = extractMainContent();
  if (!content) {
    console.log('No content found to analyze');
    return;
  }

  console.log('Content extracted, length:', content.length);

  // Send content to service worker for analysis
  chrome.runtime.sendMessage(
    {
      type: 'ANALYZE_TEXT',
      text: content.substring(0, 5000), // Limit to first 5000 chars for now
    },
    (response) => {
      if (response?.success) {
        console.log('Analysis result:', response.result);
        displayAnalysisResult(response.result);
      } else {
        console.error('Analysis failed:', response?.error);
      }
    }
  );
}

// Display analysis result on the page
function displayAnalysisResult(result: { score: number; isAI: boolean }) {
  // Remove existing badge if any
  const existingBadge = document.getElementById('fake-content-radar-badge');
  if (existingBadge) {
    existingBadge.remove();
  }

  // Create badge element
  const badge = document.createElement('div');
  badge.id = 'fake-content-radar-badge';
  badge.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 12px 16px;
    background: ${result.isAI ? '#ff4444' : '#44ff44'};
    color: white;
    border-radius: 8px;
    font-family: sans-serif;
    font-size: 14px;
    font-weight: bold;
    z-index: 10000;
    box-shadow: 0 2px 8px rgba(0,0,0,0.2);
  `;
  badge.textContent = result.isAI
    ? `⚠️ AI 생성 가능성: ${Math.round(result.score * 100)}%`
    : `✓ 사람이 작성한 콘텐츠`;

  document.body.appendChild(badge);

  // Auto-hide after 5 seconds
  setTimeout(() => {
    badge.style.transition = 'opacity 0.5s';
    badge.style.opacity = '0';
    setTimeout(() => badge.remove(), 500);
  }, 5000);
}

// Run analysis when page is loaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', analyzeContent);
} else {
  analyzeContent();
}

// Listen for messages from popup or service worker
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'REANALYZE') {
    analyzeContent();
    sendResponse({ success: true });
  }
});
