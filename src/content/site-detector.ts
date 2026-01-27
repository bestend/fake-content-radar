import { TEXT_CONFIG } from '../constants';
import type { SiteConfig } from '../types';
import selectorsConfig from '../config/selectors.json';

export type SiteKey = keyof typeof selectorsConfig;

export function detectSite(hostname: string): SiteKey | null {
  for (const [siteKey, config] of Object.entries(selectorsConfig)) {
    const siteConfig = config as SiteConfig;
    for (const pattern of siteConfig.patterns) {
      if (hostname.includes(pattern)) {
        return siteKey as SiteKey;
      }
    }
  }
  return null;
}

export function getSiteConfig(hostname: string = window.location.hostname): SiteConfig | null {
  const siteKey = detectSite(hostname);
  if (!siteKey) {
    return null;
  }
  return selectorsConfig[siteKey] as SiteConfig;
}

export function isArticlePage(): boolean {
  const config = getSiteConfig();
  if (!config) {
    return false;
  }

  const articleElement = document.querySelector(config.article);
  if (!articleElement) {
    return false;
  }

  const content = articleElement.textContent?.trim() || '';
  return content.length >= TEXT_CONFIG.MIN_LENGTH;
}

export function extractArticleContent(): string | null {
  const config = getSiteConfig();
  if (!config) {
    return null;
  }

  const contentElement = document.querySelector(config.content);
  if (!contentElement) {
    return null;
  }

  const cloned = contentElement.cloneNode(true) as HTMLElement;

  for (const excludeSelector of config.exclude) {
    const excludedElements = cloned.querySelectorAll(excludeSelector);
    excludedElements.forEach((el) => el.remove());
  }

  const text = cloned.textContent?.trim() || null;

  if (text && text.length < TEXT_CONFIG.MIN_LENGTH) {
    return null;
  }

  return text;
}

export function extractArticleTitle(): string | null {
  const config = getSiteConfig();
  if (!config) {
    return null;
  }

  const titleElement = document.querySelector(config.title);
  return titleElement?.textContent?.trim() || null;
}
