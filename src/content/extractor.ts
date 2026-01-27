// Text Extraction and Cleaning Module
// Handles DOM text extraction, cleaning, validation, and truncation

export function extractText(element: Element): string {
  const cloned = element.cloneNode(true) as HTMLElement;
  
  const codeElements = cloned.querySelectorAll('pre, code');
  codeElements.forEach((el) => el.remove());
  
  return cloned.textContent?.trim() || '';
}

export function cleanText(text: string): string {
  let cleaned = text;

  cleaned = cleaned.replace(/```[\s\S]*?```/g, '');

  cleaned = cleaned.replace(/`([^`]+)`/g, '$1');

  cleaned = cleaned
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');

  cleaned = cleaned.replace(/[\r\n]+/g, ' ');

  cleaned = cleaned.replace(/\s+/g, ' ');

  cleaned = cleaned.trim();

  return cleaned;
}

export function validateLength(text: string, minLength: number = 100): boolean {
  return text.length >= minLength;
}

export function truncateText(text: string, maxLength: number = 2000): string {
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
