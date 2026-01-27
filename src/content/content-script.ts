import { isArticlePage, extractArticleContent, getSiteConfig } from './site-detector';
import { cleanText, validateLength } from './extractor';
import { analyzeContent as performAnalysis } from './analyzer';
import { createBadge, updateBadge, showLoading, showError, removeBadge } from './badge';
import { log, logError } from '../lib/errors';

log('Content script loaded');

let lastAnalyzedUrl = '';

async function isExtensionEnabled(): Promise<boolean> {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, (response) => {
      if (response?.success) {
        resolve(response.settings.enabled);
      } else {
        resolve(true);
      }
    });
  });
}

async function analyzeContent() {
  const currentUrl = window.location.href;

  if (currentUrl === lastAnalyzedUrl) {
    log('Already analyzed this URL, skipping');
    return;
  }

  const enabled = await isExtensionEnabled();
  if (!enabled) {
    log('Extension is disabled');
    if (window === window.top) {
      removeBadge();
    }
    return;
  }

  if (!isArticlePage()) {
    log('Not an article page, skipping analysis');
    return;
  }

  const content = extractArticleContent();
  if (!content) {
    log('No content found to analyze');
    return;
  }

  log('Content extracted', { length: content.length });

  const cleaned = cleanText(content);
  if (!validateLength(cleaned)) {
    log('Content too short for analysis (< 100 characters)');
    return;
  }

  log('Content cleaned', { length: cleaned.length });
  lastAnalyzedUrl = currentUrl;

  try {
    showLoading();
    const result = await performAnalysis(cleaned);
    log('Analysis result', result);
    updateBadge(result);
  } catch (error) {
    logError('Analysis failed', error);
    showError();
  }
}

const BADGE_ID = 'fake-content-radar-badge';

function setupMutationObserver() {
  let urlCheckTimer: number | null = null;

  const observer = new MutationObserver((mutations) => {
    const isBadgeChange = mutations.every((m) => {
      const target = m.target as HTMLElement;
      return target.id === BADGE_ID || target.closest?.(`#${BADGE_ID}`);
    });
    if (isBadgeChange) return;

    if (urlCheckTimer) {
      clearTimeout(urlCheckTimer);
    }

    urlCheckTimer = window.setTimeout(() => {
      const currentUrl = window.location.href;
      if (currentUrl !== lastAnalyzedUrl) {
        log('URL changed, re-analyzing content');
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

function setupUrlChangeDetection() {
  let lastUrl = window.location.href;

  const checkUrlChange = () => {
    const currentUrl = window.location.href;
    if (currentUrl !== lastUrl) {
      lastUrl = currentUrl;
      log('URL changed via history API');
      analyzeContent();
    }
  };

  window.addEventListener('popstate', checkUrlChange);

  const originalPushState = history.pushState;
  const originalReplaceState = history.replaceState;

  history.pushState = function (...args) {
    originalPushState.apply(this, args);
    checkUrlChange();
  };

  history.replaceState = function (...args) {
    originalReplaceState.apply(this, args);
    checkUrlChange();
  };
}

function initialize() {
  const siteConfig = getSiteConfig();
  if (!siteConfig) {
    log('Site not supported, content script will not run');
    return;
  }

  log('Site detected', { hostname: window.location.hostname });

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

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'REANALYZE') {
    lastAnalyzedUrl = '';
    analyzeContent();
    sendResponse({ success: true });
  }
  
  if (message.type === 'ANALYZE_PAGE') {
    (async () => {
      try {
        const content = extractArticleContent() || document.body.innerText;
        const cleaned = cleanText(content);
        
        if (!validateLength(cleaned)) {
          sendResponse({ success: false, error: 'Content too short' });
          return;
        }
        
        const result = await performAnalysis(cleaned);
        const probability = Math.round(result.score * 100);
        sendResponse({ success: true, probability });
      } catch (error) {
        logError('Manual analysis failed', error);
        sendResponse({ success: false, error: 'Analysis failed' });
      }
    })();
  }
  
  return true;
});

initialize();
