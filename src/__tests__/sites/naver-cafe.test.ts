import { describe, it, expect, beforeEach } from 'vitest';
import { detectSite, getSiteConfig, isArticlePage, extractArticleContent } from '../../content/site-detector';

describe('Naver Cafe Site Detection', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('should detect cafe.naver.com from hostname', () => {
    const result = detectSite('cafe.naver.com');
    expect(result).toBe('cafe.naver.com');
  });

  it('should get correct site config for naver cafe', () => {
    const config = getSiteConfig('cafe.naver.com');
    expect(config).not.toBeNull();
    expect(config?.article).toContain('.ArticleContentBox');
    expect(config?.title).toContain('.title_text');
    expect(config?.content).toContain('.article_viewer');
  });

  it('should detect article page with valid content', () => {
    document.body.innerHTML = `
      <div class="ArticleContentBox">
        <div class="title_text">Cafe Post Title</div>
        <div class="article_viewer">
          ${'Cafe post content here. '.repeat(20)}
        </div>
      </div>
    `;

    Object.defineProperty(window, 'location', {
      value: { hostname: 'cafe.naver.com' },
      writable: true,
    });

    const result = isArticlePage();
    expect(result).toBe(true);
  });

  it('should extract article content excluding comments', () => {
    document.body.innerHTML = `
      <div class="ArticleContentBox">
        <div class="article_viewer">
          <p>${'Main cafe post content. '.repeat(30)}</p>
          <div class="CommentBox">Comment section</div>
        </div>
      </div>
    `;

    Object.defineProperty(window, 'location', {
      value: { hostname: 'cafe.naver.com' },
      writable: true,
    });

    const content = extractArticleContent();
    expect(content).not.toBeNull();
    expect(content).not.toContain('Comment section');
    expect(content?.length).toBeGreaterThan(100);
  });
});
