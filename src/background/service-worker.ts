// Service Worker for Fake Content Radar Chrome Extension
// Handles background tasks, offscreen document management, and message routing

console.log('Fake Content Radar service worker loaded');

// Extension installation handler
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Extension installed:', details.reason);
  
  // Initialize default settings
  chrome.storage.sync.set({
    enabled: true,
    threshold: 0.7, // AI detection threshold (0-1)
    showBadge: true,
  });
});

// Message handler for content scripts and popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Message received:', message);
  
  if (message.type === 'ANALYZE_TEXT') {
    // Forward text analysis request to offscreen document
    handleTextAnalysis(message.text)
      .then(result => sendResponse({ success: true, result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    
    return true; // Keep message channel open for async response
  }
  
  if (message.type === 'GET_SETTINGS') {
    chrome.storage.sync.get(['enabled', 'threshold', 'showBadge'], (settings) => {
      sendResponse({ success: true, settings });
    });
    
    return true;
  }
  
  if (message.type === 'UPDATE_SETTINGS') {
    chrome.storage.sync.set(message.settings, () => {
      sendResponse({ success: true });
    });
    
    return true;
  }
});

// Text analysis handler (will use offscreen document for ML inference)
async function handleTextAnalysis(text: string): Promise<{ score: number; isAI: boolean }> {
  // TODO: Implement offscreen document creation and ML inference
  // For now, return mock data
  console.log('Analyzing text:', text.substring(0, 100));
  
  // Mock analysis result
  return {
    score: 0.5,
    isAI: false,
  };
}

// Tab update handler - inject content script if needed
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    const targetSites = [
      'medium.com',
      'tistory.com',
      'blog.naver.com',
      'cafe.naver.com',
      'velog.io',
      'kakao.com',
      'wordpress.com',
    ];
    
    const isTargetSite = targetSites.some(site => tab.url?.includes(site));
    
    if (isTargetSite) {
      console.log('Target site detected:', tab.url);
      // Content script will be automatically injected via manifest
    }
  }
});
