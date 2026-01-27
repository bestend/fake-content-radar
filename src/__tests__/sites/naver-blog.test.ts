import { describe, it, expect, beforeEach } from 'vitest';
import { detectSite, getSiteConfig, isArticlePage, extractArticleContent } from '../../content/site-detector';

describe('Naver Blog Site Detection', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('should detect blog.naver.com from hostname', () => {
    const result = detectSite('blog.naver.com');
    expect(result).toBe('blog.naver.com');
  });

  it('should get correct site config for naver blog', () => {
    const config = getSiteConfig('blog.naver.com');
    expect(config).not.toBeNull();
    expect(config?.article).toBe('.se-main-container');
    expect(config?.title).toBe('.se-title-text');
    expect(config?.content).toBe('.se-main-container');
  });

  it('should detect article page with valid content', () => {
    document.body.innerHTML = `
      <div class="se-main-container">
        <div class="se-title-text">Test Blog Post</div>
        ${'Blog post content here. '.repeat(20)}
      </div>
    `;

    Object.defineProperty(window, 'location', {
      value: { hostname: 'blog.naver.com' },
      writable: true,
    });

    const result = isArticlePage();
    expect(result).toBe(true);
  });

  it('should extract article content excluding stickers', () => {
    document.body.innerHTML = `
      <div class="se-main-container">
        <p>${'Main blog content. '.repeat(30)}</p>
        <div class="se-sticker">Sticker content</div>
      </div>
    `;

    Object.defineProperty(window, 'location', {
      value: { hostname: 'blog.naver.com' },
      writable: true,
    });

    const content = extractArticleContent();
    expect(content).not.toBeNull();
    expect(content).not.toContain('Sticker content');
    expect(content?.length).toBeGreaterThan(100);
  });
});
