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
  // Ignore messages meant for offscreen document
  if (message.target === 'offscreen') {
    return false;
  }
  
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

// Offscreen document management
const OFFSCREEN_DOCUMENT_PATH = 'dist/offscreen.html';
let creatingOffscreen: Promise<void> | null = null;

/**
 * Check if offscreen document exists
 */
async function hasOffscreenDocument(): Promise<boolean> {
  const offscreenUrl = chrome.runtime.getURL(OFFSCREEN_DOCUMENT_PATH);
  
  // Use runtime.getContexts for Chrome 116+
  if ('getContexts' in chrome.runtime) {
    const contexts = await chrome.runtime.getContexts({
      contextTypes: ['OFFSCREEN_DOCUMENT'],
      documentUrls: [offscreenUrl],
    });
    return contexts.length > 0;
  }
  
  // Fallback for older Chrome versions
  const matchedClients = await (self as any).clients.matchAll();
  return matchedClients.some((client: any) => client.url === offscreenUrl);
}

/**
 * Setup offscreen document (singleton pattern)
 * Ensures only one offscreen document exists at a time
 */
async function setupOffscreenDocument(): Promise<void> {
  const exists = await hasOffscreenDocument();
  
  if (exists) {
    console.log('Offscreen document already exists');
    return;
  }
  
  // Prevent concurrent creation
  if (creatingOffscreen) {
    console.log('Waiting for offscreen document creation...');
    await creatingOffscreen;
    return;
  }
  
  console.log('Creating offscreen document...');
  creatingOffscreen = chrome.offscreen.createDocument({
    url: OFFSCREEN_DOCUMENT_PATH,
    reasons: [chrome.offscreen.Reason.DOM_SCRAPING],
    justification: 'Run ML inference using Transformers.js for AI content detection',
  });
  
  await creatingOffscreen;
  creatingOffscreen = null;
  console.log('Offscreen document created');
}

/**
 * Close offscreen document
 */
async function closeOffscreenDocument(): Promise<void> {
  const exists = await hasOffscreenDocument();
  
  if (exists) {
    console.log('Closing offscreen document...');
    await chrome.offscreen.closeDocument();
    console.log('Offscreen document closed');
  }
}

/**
 * Text analysis handler using offscreen document for ML inference
 */
async function handleTextAnalysis(text: string): Promise<{ score: number; isAI: boolean }> {
  console.log('Analyzing text:', text.substring(0, 100));
  
  try {
    // Ensure offscreen document exists
    await setupOffscreenDocument();
    
    // Send analysis request to offscreen document
    const response = await chrome.runtime.sendMessage({
      target: 'offscreen',
      type: 'ANALYZE_TEXT',
      text,
    });
    
    if (response && response.type === 'ANALYSIS_RESULT') {
      const probability = response.probability;
      const threshold = 0.7; // TODO: Get from settings
      
      return {
        score: probability,
        isAI: probability >= threshold,
      };
    }
    
    // Fallback if response is invalid
    console.warn('Invalid response from offscreen document:', response);
    return {
      score: 0.5,
      isAI: false,
    };
  } catch (error) {
    console.error('Error in text analysis:', error);
    return {
      score: 0.5,
      isAI: false,
    };
  }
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
