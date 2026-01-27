import { THRESHOLD } from '../constants';
import type { AnalysisResult, Message, SettingsResponse, AnalysisResponse } from '../types';
import { analyzeText } from './analyzer';

console.log('[FakeContentRadar] Service worker loaded');

chrome.runtime.onInstalled.addListener((details) => {
  console.log('[FakeContentRadar] Extension installed:', details.reason);

  chrome.storage.sync.set({
    enabled: true,
    threshold: THRESHOLD.DEFAULT,
    showBadge: true,
  });
});

chrome.runtime.onMessage.addListener((message: Message, _sender, sendResponse) => {
  if (message.target === 'offscreen') {
    return false;
  }

  if (message.type === 'ANALYZE_TEXT') {
    handleAnalyzeText(message.text)
      .then((result) => sendResponse({ success: true, result } as AnalysisResponse))
      .catch((error) => sendResponse({ success: false, error: error.message }));
    return true;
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

  return false;
});

async function handleAnalyzeText(text: string): Promise<AnalysisResult> {
  console.log('[FakeContentRadar] Analyzing text:', text.substring(0, 100));

  try {
    const result = await analyzeText(text);
    console.log('[FakeContentRadar] Analysis result:', result);
    return result;
  } catch (error) {
    console.error('[FakeContentRadar] Analysis error:', error);
    return { score: 0.5, isAI: false };
  }
}

async function isCustomSite(url: string): Promise<boolean> {
  const result = (await chrome.storage.local.get('customSites')) as { customSites?: string[] };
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
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${escaped}$`, 'i');
}

async function injectContentScript(tabId: number) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['dist/content-script.js'],
    });
  } catch (error) {
    console.error('[FakeContentRadar] Failed to inject content script:', error);
  }
}

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    const isCustom = await isCustomSite(tab.url);
    if (isCustom) {
      await injectContentScript(tabId);
    }
  }
});
