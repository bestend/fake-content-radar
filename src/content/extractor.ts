import { TEXT_CONFIG } from '../constants';

export function extractText(element: Element): string {
  const cloned = element.cloneNode(true) as HTMLElement;

  const codeElements = cloned.querySelectorAll('pre, code');
  codeElements.forEach((el) => el.remove());

  return cloned.textContent?.trim() || '';
}

export function cleanText(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function validateLength(text: string, minLength: number = TEXT_CONFIG.MIN_LENGTH): boolean {
  return text.length >= minLength;
}

export function truncateText(text: string, maxLength: number = TEXT_CONFIG.MAX_LENGTH): string {
  if (text.length <= maxLength) {
    return text;
  }

  const truncated = text.substring(0, maxLength);
  const lastPeriod = truncated.lastIndexOf('. ');

  if (lastPeriod > maxLength * 0.7) {
    return truncated.substring(0, lastPeriod + 1).trim();
  }

  const lastSpace = truncated.lastIndexOf(' ');

  if (lastSpace > 0) {
    return truncated.substring(0, lastSpace).trim();
  }

  return truncated.trim();
}
