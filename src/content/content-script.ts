// Content Script for Fake Content Radar Chrome Extension
// Runs on target blog/news sites to extract and analyze content

import { isArticlePage, extractArticleContent, getSiteConfig } from './site-detector';
import { extractText, cleanText, validateLength } from './extractor';
import { analyzeContent as performAnalysis } from './analyzer';
import type { AnalysisResult } from './analyzer';

console.log('Fake Content Radar content script loaded');

// Track last analyzed URL to avoid duplicate analysis
let lastAnalyzedUrl = '';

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

// Analyze content and display results
async function analyzeContent() {
  const currentUrl = window.location.href;
  
  if (currentUrl === lastAnalyzedUrl) {
    console.log('Already analyzed this URL, skipping');
    return;
  }

  const enabled = await isExtensionEnabled();
  if (!enabled) {
    console.log('Extension is disabled');
    return;
  }

  if (!isArticlePage()) {
    console.log('Not an article page, skipping analysis');
    return;
  }

  const content = extractArticleContent();
  if (!content) {
    console.log('No content found to analyze');
    return;
  }

  console.log('Content extracted, length:', content.length);

  // Clean and validate text
  const cleaned = cleanText(content);
  if (!validateLength(cleaned)) {
    console.log('Content too short for analysis (< 100 characters)');
    return;
  }

  console.log('Content cleaned, length:', cleaned.length);
  lastAnalyzedUrl = currentUrl;

  try {
    // Perform analysis using analyzer module
    const result = await performAnalysis(cleaned);
    console.log('Analysis result:', result);
    displayAnalysisResult(result);
  } catch (error) {
    console.error('Analysis failed:', error);
  }
}

// Display analysis result on the page
function displayAnalysisResult(result: AnalysisResult) {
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

// Setup MutationObserver for SPA navigation
function setupMutationObserver() {
  let urlCheckTimer: number | null = null;
  
  const observer = new MutationObserver(() => {
    if (urlCheckTimer) {
      clearTimeout(urlCheckTimer);
    }
    
    urlCheckTimer = window.setTimeout(() => {
      const currentUrl = window.location.href;
      if (currentUrl !== lastAnalyzedUrl) {
        console.log('URL changed, re-analyzing content');
        analyzeContent();
      }
    }, 500);
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  return observer;
}

// Setup URL change detection for SPA navigation
function setupUrlChangeDetection() {
  let lastUrl = window.location.href;
  
  const checkUrlChange = () => {
    const currentUrl = window.location.href;
    if (currentUrl !== lastUrl) {
      lastUrl = currentUrl;
      console.log('URL changed via history API');
      analyzeContent();
    }
  };

  window.addEventListener('popstate', checkUrlChange);
  
  const originalPushState = history.pushState;
  const originalReplaceState = history.replaceState;

  history.pushState = function(...args) {
    originalPushState.apply(this, args);
    checkUrlChange();
  };

  history.replaceState = function(...args) {
    originalReplaceState.apply(this, args);
    checkUrlChange();
  };
}

// Initialize content script
function initialize() {
  const siteConfig = getSiteConfig();
  if (!siteConfig) {
    console.log('Site not supported, content script will not run');
    return;
  }

  console.log('Site detected:', window.location.hostname);
  
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      analyzeContent();
      setupMutationObserver();
      setupUrlChangeDetection();
    });
  } else {
    analyzeContent();
    setupMutationObserver();
    setupUrlChangeDetection();
  }
}

// Listen for messages from popup or service worker
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'REANALYZE') {
    lastAnalyzedUrl = '';
    analyzeContent();
    sendResponse({ success: true });
  }
  return true;
});

// Start the content script
initialize();
