import { describe, it, expect, beforeEach } from 'vitest';
import { detectSite, getSiteConfig, isArticlePage, extractArticleContent } from '../../content/site-detector';

describe('Brunch Site Detection', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('should detect brunch.co.kr from hostname', () => {
    const result = detectSite('brunch.co.kr');
    expect(result).toBe('brunch.co.kr');
  });

  it('should get correct site config for brunch', () => {
    const config = getSiteConfig('brunch.co.kr');
    expect(config).not.toBeNull();
    expect(config?.article).toBe('.wrap_body');
    expect(config?.title).toBe('.cover_title');
    expect(config?.content).toBe('.wrap_body');
  });

  it('should detect article page with valid content', () => {
    document.body.innerHTML = `
      <div class="wrap_body">
        <div class="cover_title">Brunch Article Title</div>
        <div>
          ${'Brunch article content here. '.repeat(20)}
        </div>
      </div>
    `;

    Object.defineProperty(window, 'location', {
      value: { hostname: 'brunch.co.kr' },
      writable: true,
    });

    const result = isArticlePage();
    expect(result).toBe(true);
  });

  it('should extract article content excluding author info', () => {
    document.body.innerHTML = `
      <div class="wrap_body">
        <p>${'Main brunch content. '.repeat(30)}</p>
        <div class="wrap_author_info">Author information</div>
      </div>
    `;

    Object.defineProperty(window, 'location', {
      value: { hostname: 'brunch.co.kr' },
      writable: true,
    });

    const content = extractArticleContent();
    expect(content).not.toBeNull();
    expect(content).not.toContain('Author information');
    expect(content?.length).toBeGreaterThan(100);
  });
});
