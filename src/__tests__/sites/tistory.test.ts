import { describe, it, expect, beforeEach } from 'vitest';
import { detectSite, getSiteConfig, isArticlePage, extractArticleContent } from '../../content/site-detector';

describe('Tistory Site Detection', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('should detect tistory.com from hostname', () => {
    const result = detectSite('myblog.tistory.com');
    expect(result).toBe('tistory.com');
  });

  it('should get correct site config for tistory', () => {
    const config = getSiteConfig('myblog.tistory.com');
    expect(config).not.toBeNull();
    expect(config?.article).toContain('.article-view');
    expect(config?.title).toContain('.title_area');
    expect(config?.content).toContain('.contents_style');
  });

  it('should detect article page with valid content', () => {
    document.body.innerHTML = `
      <div class="article-view">
        <div class="title_area">Test Article</div>
        <div class="contents_style">
          ${'Article content here. '.repeat(20)}
        </div>
      </div>
    `;

    Object.defineProperty(window, 'location', {
      value: { hostname: 'myblog.tistory.com' },
      writable: true,
    });

    const result = isArticlePage();
    expect(result).toBe(true);
  });

  it('should extract article content excluding tags', () => {
    document.body.innerHTML = `
      <div class="article-view">
        <div class="contents_style">
          <p>${'Main article content. '.repeat(30)}</p>
          <div class="area_tag">Tags: tech, blog</div>
        </div>
      </div>
    `;

    Object.defineProperty(window, 'location', {
      value: { hostname: 'myblog.tistory.com' },
      writable: true,
    });

    const content = extractArticleContent();
    expect(content).not.toBeNull();
    expect(content).not.toContain('Tags:');
    expect(content?.length).toBeGreaterThan(100);
  });
});
