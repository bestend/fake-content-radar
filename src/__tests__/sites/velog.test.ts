import { describe, it, expect, beforeEach } from 'vitest';
import { detectSite, getSiteConfig, isArticlePage, extractArticleContent } from '../../content/site-detector';

describe('Velog Site Detection', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('should detect velog.io from hostname', () => {
    const result = detectSite('velog.io');
    expect(result).toBe('velog.io');
  });

  it('should get correct site config for velog', () => {
    const config = getSiteConfig('velog.io');
    expect(config).not.toBeNull();
    expect(config?.article).toBe('.atom-one');
    expect(config?.title).toBe('h1');
    expect(config?.content).toBe('.atom-one');
  });

  it('should detect article page with valid content', () => {
    document.body.innerHTML = `
      <div class="atom-one">
        <h1>Velog Post Title</h1>
        <div>
          ${'Velog post content here. '.repeat(20)}
        </div>
      </div>
    `;

    Object.defineProperty(window, 'location', {
      value: { hostname: 'velog.io' },
      writable: true,
    });

    const result = isArticlePage();
    expect(result).toBe(true);
  });

  it('should extract article content excluding tags', () => {
    document.body.innerHTML = `
      <div class="atom-one">
        <p>${'Main velog content. '.repeat(30)}</p>
        <div class="tags">Tags: javascript, react</div>
      </div>
    `;

    Object.defineProperty(window, 'location', {
      value: { hostname: 'velog.io' },
      writable: true,
    });

    const content = extractArticleContent();
    expect(content).not.toBeNull();
    expect(content).not.toContain('Tags:');
    expect(content?.length).toBeGreaterThan(100);
  });
});
