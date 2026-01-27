import { describe, it, expect, beforeEach } from 'vitest';
import { detectSite, getSiteConfig, isArticlePage, extractArticleContent } from '../../content/site-detector';

describe('Medium.com Site Detection', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('should detect medium.com from hostname', () => {
    const result = detectSite('medium.com');
    expect(result).toBe('medium.com');
  });

  it('should detect subdomain medium.com', () => {
    const result = detectSite('blog.medium.com');
    expect(result).toBe('medium.com');
  });

  it('should get correct site config for medium.com', () => {
    const config = getSiteConfig('medium.com');
    expect(config).not.toBeNull();
    expect(config?.article).toBe('article');
    expect(config?.title).toBe('h1');
    expect(config?.content).toBe('article section');
  });

  it('should detect article page with valid content', () => {
    document.body.innerHTML = `
      <article>
        <h1>Test Article Title</h1>
        <section>
          ${'Lorem ipsum dolor sit amet. '.repeat(20)}
        </section>
      </article>
    `;

    // Mock window.location.hostname
    Object.defineProperty(window, 'location', {
      value: { hostname: 'medium.com' },
      writable: true,
    });

    const result = isArticlePage();
    expect(result).toBe(true);
  });

  it('should not detect article page with insufficient content', () => {
    document.body.innerHTML = `
      <article>
        <h1>Short</h1>
        <section>Too short</section>
      </article>
    `;

    Object.defineProperty(window, 'location', {
      value: { hostname: 'medium.com' },
      writable: true,
    });

    const result = isArticlePage();
    expect(result).toBe(false);
  });

  it('should extract article content excluding comments', () => {
    document.body.innerHTML = `
      <article>
        <section>
          <p>${'Main article content. '.repeat(30)}</p>
          <div class="pw-responses">Comment section</div>
        </section>
      </article>
    `;

    Object.defineProperty(window, 'location', {
      value: { hostname: 'medium.com' },
      writable: true,
    });

    const content = extractArticleContent();
    expect(content).not.toBeNull();
    expect(content).not.toContain('Comment section');
    expect(content?.length).toBeGreaterThan(100);
  });
});
