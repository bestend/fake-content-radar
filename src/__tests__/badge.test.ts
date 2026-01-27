import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createBadge, updateBadge, showLoading, showError, removeBadge } from '../content/badge';

describe('Badge Component', () => {
  const BADGE_ID = 'fake-content-radar-badge';

  beforeEach(() => {
    const existing = document.getElementById(BADGE_ID);
    if (existing) existing.remove();
  });

  afterEach(() => {
    const existing = document.getElementById(BADGE_ID);
    if (existing) existing.remove();
  });

  it('should create badge with Shadow DOM', () => {
    createBadge();
    const host = document.getElementById(BADGE_ID);
    expect(host).not.toBeNull();
    expect(host?.shadowRoot).not.toBeNull();
  });

  it('should be positioned at bottom-right', () => {
    createBadge();
    const host = document.getElementById(BADGE_ID);
    
    expect(host?.style.position).toBe('fixed');
    expect(host?.style.bottom).toBe('20px');
    expect(host?.style.right).toBe('20px');
  });

  it('should show loading state', () => {
    showLoading();
    const host = document.getElementById(BADGE_ID);
    expect(host).not.toBeNull();
    const shadow = host?.shadowRoot;
    const badge = shadow?.querySelector('.badge');
    expect(badge?.textContent).toContain('분석중');
  });

  it('should show green for low AI probability (<50%)', () => {
    updateBadge({ score: 0.1, isAI: false });
    const host = document.getElementById(BADGE_ID);
    const shadow = host?.shadowRoot;
    const badge = shadow?.querySelector('.badge') as HTMLElement;
    
    expect(badge.style.backgroundColor).toBe('#22c55e');
    expect(shadow?.textContent).toContain('10%');
  });

  it('should show yellow for medium AI probability (50-80%)', () => {
    updateBadge({ score: 0.65, isAI: true });
    const host = document.getElementById(BADGE_ID);
    const shadow = host?.shadowRoot;
    const badge = shadow?.querySelector('.badge') as HTMLElement;
    
    expect(badge.style.backgroundColor).toBe('#eab308');
    expect(shadow?.textContent).toContain('65%');
  });

  it('should show red for high AI probability (>80%)', () => {
    updateBadge({ score: 0.95, isAI: true });
    const host = document.getElementById(BADGE_ID);
    const shadow = host?.shadowRoot;
    const badge = shadow?.querySelector('.badge') as HTMLElement;
    
    expect(badge.style.backgroundColor).toBe('#ef4444');
    expect(shadow?.textContent).toContain('95%');
  });

  it('should show error state', () => {
    showError();
    const host = document.getElementById(BADGE_ID);
    const shadow = host?.shadowRoot;
    const badge = shadow?.querySelector('.badge') as HTMLElement;
    
    expect(badge.style.backgroundColor).toBe('#6b7280');
    expect(shadow?.textContent).toContain('오류');
  });

  it('should be removable', () => {
    createBadge();
    expect(document.getElementById(BADGE_ID)).not.toBeNull();
    removeBadge();
    expect(document.getElementById(BADGE_ID)).toBeNull();
  });
  
  it('should not create duplicate badges', () => {
    createBadge();
    createBadge();
    const badges = document.querySelectorAll(`#${BADGE_ID}`);
    expect(badges.length).toBe(1);
  });
});
