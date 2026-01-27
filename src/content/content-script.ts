import { isArticlePage, extractArticleContent, getSiteConfig } from './site-detector';
import { cleanText, validateLength } from './extractor';
import { analyzeContent as performAnalysis } from './analyzer';
import { updateBadge, showLoading, showError, removeBadge } from './badge';
import { BADGE_ID, DEBOUNCE_MS, TEXT_CONFIG } from '../constants';
import type { SettingsResponse } from '../types';

const PREFIX = '[FakeContentRadar]';

console.log(`${PREFIX} Content script loaded`);

let lastAnalyzedUrl = '';

async function isExtensionEnabled(): Promise<boolean> {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, (response: SettingsResponse) => {
      resolve(response?.success ? response.settings?.enabled ?? true : true);
    });
  });
}

async function analyzeContent() {
  const currentUrl = window.location.href;

  if (currentUrl === lastAnalyzedUrl) {
    return;
  }

  const enabled = await isExtensionEnabled();
  if (!enabled) {
    if (window === window.top) {
      removeBadge();
    }
    return;
  }

  if (!isArticlePage()) {
    return;
  }

  const content = extractArticleContent();
  if (!content) {
    return;
  }

  const cleaned = cleanText(content);
  if (!validateLength(cleaned)) {
    return;
  }

  lastAnalyzedUrl = currentUrl;

  try {
    showLoading();
    const result = await performAnalysis(cleaned);
    updateBadge(result);
  } catch (error) {
    console.error(`${PREFIX} Analysis failed`, error);
    showError();
  }
}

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
        analyzeContent();
      }
    }, DEBOUNCE_MS);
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
    return;
  }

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

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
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
        console.error(`${PREFIX} Manual analysis failed`, error);
        sendResponse({ success: false, error: 'Analysis failed' });
      }
    })();
  }

  return true;
});

initialize();
