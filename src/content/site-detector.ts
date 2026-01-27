// Site detection logic for Fake Content Radar
// Detects which blog/news platform the current page is on

import selectorsConfig from '../config/selectors.json';

export interface SiteConfig {
  patterns: string[];
  article: string;
  title: string;
  content: string;
  exclude: string[];
}

export type SiteKey = keyof typeof selectorsConfig;

/**
 * Detect which site the current page is on based on hostname
 * @param hostname - The hostname to check (e.g., window.location.hostname)
 * @returns Site key if detected, null otherwise
 */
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

/**
 * Get site configuration for the current page
 * @param hostname - The hostname to check (defaults to window.location.hostname)
 * @returns Site configuration if detected, null otherwise
 */
export function getSiteConfig(hostname: string = window.location.hostname): SiteConfig | null {
  const siteKey = detectSite(hostname);
  if (!siteKey) {
    return null;
  }
  return selectorsConfig[siteKey] as SiteConfig;
}

/**
 * Check if the current page is an article page (not home, list, etc.)
 * @returns true if the page appears to be an article page
 */
export function isArticlePage(): boolean {
  const config = getSiteConfig();
  if (!config) {
    return false;
  }

  // Check if article container exists
  const articleElement = document.querySelector(config.article);
  if (!articleElement) {
    return false;
  }

  // Check if there's meaningful content (at least 100 characters)
  const content = articleElement.textContent?.trim() || '';
  return content.length >= 100;
}

/**
 * Extract main article content from the page
 * @returns Extracted text content, or null if not found
 */
export function extractArticleContent(): string | null {
  const config = getSiteConfig();
  if (!config) {
    return null;
  }

  // Find content element
  const contentElement = document.querySelector(config.content);
  if (!contentElement) {
    return null;
  }

  // Clone the element to avoid modifying the DOM
  const cloned = contentElement.cloneNode(true) as HTMLElement;

  // Remove excluded elements (comments, ads, etc.)
  for (const excludeSelector of config.exclude) {
    const excludedElements = cloned.querySelectorAll(excludeSelector);
    excludedElements.forEach((el) => el.remove());
  }

  // Extract text content
  const text = cloned.textContent?.trim() || null;

  // Validate minimum length
  if (text && text.length < 100) {
    return null;
  }

  return text;
}

/**
 * Extract article title from the page
 * @returns Article title, or null if not found
 */
export function extractArticleTitle(): string | null {
  const config = getSiteConfig();
  if (!config) {
    return null;
  }

  const titleElement = document.querySelector(config.title);
  return titleElement?.textContent?.trim() || null;
}
