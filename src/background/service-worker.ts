import { THRESHOLD } from '../constants';
import type { AnalysisResult, Message, SettingsResponse, AnalysisResponse } from '../types';
import { analyzeText } from './analyzer';

console.log('[FakeContentRadar] Service worker loaded');

const DEFAULT_SETTINGS: { enabled: boolean; threshold: number; showBadge: boolean } = {
  enabled: true,
  threshold: THRESHOLD.DEFAULT,
  showBadge: true,
};

const DEFAULT_SETTING_KEYS = ['enabled', 'threshold', 'showBadge'];

chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('[FakeContentRadar] Extension installed:', details.reason);

  if (details.reason === 'install') {
    await chrome.storage.local.set(DEFAULT_SETTINGS);
    return;
  }

  // On update, preserve user values and only backfill missing keys.
  const current = (await chrome.storage.local.get(DEFAULT_SETTING_KEYS)) as Record<string, unknown>;
  const missing: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    if (current[key] === undefined) {
      missing[key] = value;
    }
  }

  if (Object.keys(missing).length > 0) {
    await chrome.storage.local.set(missing);
  }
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
    chrome.storage.local.get(DEFAULT_SETTING_KEYS, (settingsRaw) => {
      const settings = {
        enabled: typeof settingsRaw.enabled === 'boolean' ? settingsRaw.enabled : DEFAULT_SETTINGS.enabled,
        threshold: typeof settingsRaw.threshold === 'number' ? settingsRaw.threshold : DEFAULT_SETTINGS.threshold,
        showBadge: typeof settingsRaw.showBadge === 'boolean' ? settingsRaw.showBadge : DEFAULT_SETTINGS.showBadge,
      };
      sendResponse({ success: true, settings } as SettingsResponse);
    });
    return true;
  }

  if (message.type === 'UPDATE_SETTINGS') {
    chrome.storage.local.set(message.settings, () => {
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

async function getMatchingCustomSitePattern(url: string): Promise<string | null> {
  const result = (await chrome.storage.local.get('customSites')) as { customSites?: string[] };
  const customSites = result.customSites || [];

  for (const pattern of customSites) {
    const regex = patternToRegex(pattern);
    if (regex.test(url)) {
      return pattern;
    }
  }

  return null;
}

function patternToRegex(pattern: string): RegExp {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${escaped}$`, 'i');
}

async function hasOriginPermission(pattern: string): Promise<boolean> {
  try {
    return await chrome.permissions.contains({ origins: [pattern] });
  } catch {
    return false;
  }
}

async function injectContentScript(tabId: number) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      files: ['dist/content-script.js'],
    });
  } catch (error) {
    console.error('[FakeContentRadar] Failed to inject content script:', error);
  }
}

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete' || !tab.url) {
    return;
  }

  const matchedPattern = await getMatchingCustomSitePattern(tab.url);
  if (!matchedPattern) {
    return;
  }

  const hasPermission = await hasOriginPermission(matchedPattern);
  if (!hasPermission) {
    console.warn('[FakeContentRadar] Missing host permission for custom site:', matchedPattern);
    return;
  }

  await injectContentScript(tabId);
});
