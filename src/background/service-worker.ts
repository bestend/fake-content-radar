// Service Worker for Fake Content Radar Chrome Extension
// Handles background tasks, offscreen document management, and message routing

import {
  extractLinguisticFeatures,
  calculateLinguisticScore,
  combineScores,
} from '../lib/linguistic-features';

console.log('Fake Content Radar service worker loaded');

// Extension installation handler
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Extension installed:', details.reason);
  
  chrome.storage.sync.set({
    enabled: true,
    threshold: 0.8,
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

function getDynamicThreshold(textLength: number): number {
  if (textLength < 300) return 0.85;
  if (textLength < 1000) return 0.80;
  return 0.75;
}

async function handleTextAnalysis(text: string): Promise<{ score: number; isAI: boolean; modelScore?: number; linguisticScore?: number }> {
  console.log('Analyzing text:', text.substring(0, 100));
  
  try {
    // 1. Extract linguistic features using oktjs (KatFishNet approach)
    let linguisticScore = 0.5;
    try {
      const features = extractLinguisticFeatures(text);
      linguisticScore = calculateLinguisticScore(features);
      console.log('Linguistic features:', features);
      console.log('Linguistic score:', linguisticScore);
    } catch (linguisticError) {
      console.warn('Linguistic analysis failed, using default:', linguisticError);
    }
    
    // 2. Get DeBERTa model score from offscreen document
    await setupOffscreenDocument();
    
    const response = await chrome.runtime.sendMessage({
      target: 'offscreen',
      type: 'ANALYZE_TEXT',
      text,
    });
    
    if (response && response.type === 'ANALYSIS_RESULT') {
      const modelScore = response.probability;
      
      // 3. Combine scores (70% model, 30% linguistic)
      const hybridScore = combineScores(modelScore, linguisticScore, 0.7);
      const threshold = getDynamicThreshold(text.length);
      
      console.log(`Hybrid scoring: model=${modelScore.toFixed(3)}, linguistic=${linguisticScore.toFixed(3)}, combined=${hybridScore.toFixed(3)}`);
      
      return {
        score: hybridScore,
        isAI: hybridScore >= threshold,
        modelScore,
        linguisticScore,
      };
    }
    
    console.warn('Invalid response from offscreen document:', response);
    return {
      score: linguisticScore,  // Fallback to linguistic score only
      isAI: linguisticScore >= 0.7,
      linguisticScore,
    };
  } catch (error) {
    console.error('Error in text analysis:', error);
    return {
      score: 0.5,
      isAI: false,
    };
  }
}

async function isCustomSite(url: string): Promise<boolean> {
  const result = await chrome.storage.local.get('customSites') as { customSites?: string[] };
  const customSites = result.customSites || [];
  
  for (const pattern of customSites) {
    const regex = patternToRegex(pattern);
    if (regex.test(url)) {
      return true;
    }
  }
  return false;
}

function patternToRegex(pattern: string): RegExp {
  const escaped = pattern
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*');
  return new RegExp(`^${escaped}$`, 'i');
}

async function injectContentScript(tabId: number) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['dist/content-script.js'],
    });
    console.log('Content script injected into tab:', tabId);
  } catch (error) {
    console.error('Failed to inject content script:', error);
  }
}

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    const isCustom = await isCustomSite(tab.url);
    
    if (isCustom) {
      console.log('Custom site detected, injecting content script:', tab.url);
      await injectContentScript(tabId);
    }
  }
});
