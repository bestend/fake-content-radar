import type { AnalysisResult } from './analyzer';

const BADGE_ID = 'fake-content-radar-badge';

function getTargetDocument(): Document {
  try {
    if (window.top && window.top.document) {
      return window.top.document;
    }
  } catch (_) {
    void _;
  }
  return document;
}

export function createBadge(): void {
  const targetDoc = getTargetDocument();
  if (targetDoc.getElementById(BADGE_ID)) return;

  const host = targetDoc.createElement('div');
  host.id = BADGE_ID;
  Object.assign(host.style, {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    zIndex: '999999',
  });

  const shadow = host.attachShadow({ mode: 'open' });
  const style = targetDoc.createElement('style');
  style.textContent = `
    .badge {
      padding: 8px 16px;
      border-radius: 8px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 14px;
      color: white;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2);
      transition: background-color 0.3s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      min-width: 80px;
      font-weight: 500;
    }
    .loading {
      animation: pulse 1.5s infinite;
    }
    @keyframes pulse {
      0% { opacity: 1; }
      50% { opacity: 0.5; }
      100% { opacity: 1; }
    }
  `;

  const badge = targetDoc.createElement('div');
  badge.className = 'badge';
  
  shadow.appendChild(style);
  shadow.appendChild(badge);
  targetDoc.body.appendChild(host);
}

function getScoreDisplay(score: number): { color: string; label: string } {
  if (score >= 0.9) return { color: '#dc2626', label: 'AI 확신' };
  if (score >= 0.7) return { color: '#f97316', label: 'AI 의심' };
  if (score >= 0.5) return { color: '#eab308', label: '불확실' };
  return { color: '#22c55e', label: '인간' };
}

export function updateBadge(result: AnalysisResult): void {
  const targetDoc = getTargetDocument();
  const host = targetDoc.getElementById(BADGE_ID);
  if (!host || !host.shadowRoot) {
    createBadge();
    return updateBadge(result);
  }

  const badge = host.shadowRoot.querySelector('.badge') as HTMLElement;
  if (!badge) return;

  const percentage = Math.round(result.score * 100);
  const { color, label } = getScoreDisplay(result.score);
  
  badge.style.backgroundColor = color;
  badge.textContent = `${label}: ${percentage}%`;
  badge.classList.remove('loading');
}

export function showLoading(): void {
  const targetDoc = getTargetDocument();
  const host = targetDoc.getElementById(BADGE_ID);
  if (!host || !host.shadowRoot) {
    createBadge();
    return showLoading();
  }

  const badge = host.shadowRoot.querySelector('.badge') as HTMLElement;
  if (!badge) return;

  badge.style.backgroundColor = '#3b82f6';
  badge.textContent = '분석중...';
  badge.classList.add('loading');
}

export function showError(): void {
  const targetDoc = getTargetDocument();
  const host = targetDoc.getElementById(BADGE_ID);
  if (!host || !host.shadowRoot) {
    createBadge();
    return showError();
  }

  const badge = host.shadowRoot.querySelector('.badge') as HTMLElement;
  if (!badge) return;

  badge.style.backgroundColor = '#6b7280';
  badge.textContent = '오류';
  badge.classList.remove('loading');
}

export function removeBadge(): void {
  const targetDoc = getTargetDocument();
  const host = targetDoc.getElementById(BADGE_ID);
  if (host) {
    host.remove();
  }
}
