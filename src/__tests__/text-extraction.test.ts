// TDD Tests for Text Extraction and Analysis Pipeline
// Tests cover: extraction, cleaning, validation, truncation, and analysis coordination

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { extractText, cleanText, validateLength, truncateText } from '../content/extractor';
import { analyzeContent } from '../content/analyzer';

describe('Text Extraction', () => {
  describe('extractText', () => {
    it('should extract text from simple element', () => {
      const div = document.createElement('div');
      div.textContent = 'Hello World';
      
      const result = extractText(div);
      expect(result).toBe('Hello World');
    });

    it('should extract text from nested elements', () => {
      const div = document.createElement('div');
      div.innerHTML = '<p>First paragraph</p><p>Second paragraph</p>';
      
      const result = extractText(div);
      expect(result).toContain('First paragraph');
      expect(result).toContain('Second paragraph');
    });

    it('should handle empty elements', () => {
      const div = document.createElement('div');
      
      const result = extractText(div);
      expect(result).toBe('');
    });

    it('should preserve whitespace between elements', () => {
      const div = document.createElement('div');
      div.innerHTML = '<span>Hello</span> <span>World</span>';
      
      const result = extractText(div);
      expect(result).toContain('Hello');
      expect(result).toContain('World');
    });
  });

  describe('cleanText', () => {
    it('should remove extra whitespace', () => {
      const text = 'Hello    World\n\n\nTest';
      
      const result = cleanText(text);
      expect(result).toBe('Hello World Test');
    });

    it('should remove code blocks (triple backticks)', () => {
      const text = 'Normal text\n```javascript\nconst x = 1;\n```\nMore text';
      
      const result = cleanText(text);
      expect(result).not.toContain('const x = 1');
      expect(result).toContain('Normal text');
      expect(result).toContain('More text');
    });

    it('should remove inline code (single backticks)', () => {
      const text = 'Use `console.log()` for debugging';
      
      const result = cleanText(text);
      expect(result).not.toContain('`');
      expect(result).toContain('console.log()');
    });

    it('should normalize line breaks', () => {
      const text = 'Line 1\r\nLine 2\rLine 3\nLine 4';
      
      const result = cleanText(text);
      expect(result).toBe('Line 1 Line 2 Line 3 Line 4');
    });

    it('should remove HTML entities', () => {
      const text = 'Hello &amp; goodbye &lt;tag&gt; &quot;quote&quot;';
      
      const result = cleanText(text);
      expect(result).toBe('Hello & goodbye <tag> "quote"');
    });

    it('should handle empty string', () => {
      const result = cleanText('');
      expect(result).toBe('');
    });

    it('should handle only whitespace', () => {
      const result = cleanText('   \n\n\t  ');
      expect(result).toBe('');
    });

    it('should remove special characters but keep punctuation', () => {
      const text = 'Hello, world! How are you? I\'m fine.';
      
      const result = cleanText(text);
      expect(result).toContain(',');
      expect(result).toContain('!');
      expect(result).toContain('?');
      expect(result).toContain('\'');
    });

    it('should handle Korean text', () => {
      const text = '안녕하세요.   여러분!';
      
      const result = cleanText(text);
      expect(result).toBe('안녕하세요. 여러분!');
    });

    it('should remove multiple code blocks', () => {
      const text = 'Text 1\n```\ncode 1\n```\nText 2\n```\ncode 2\n```\nText 3';
      
      const result = cleanText(text);
      expect(result).not.toContain('code 1');
      expect(result).not.toContain('code 2');
      expect(result).toContain('Text 1');
      expect(result).toContain('Text 2');
      expect(result).toContain('Text 3');
    });
  });

  describe('validateLength', () => {
    it('should return true for text >= 100 characters', () => {
      const text = 'a'.repeat(100);
      
      const result = validateLength(text);
      expect(result).toBe(true);
    });

    it('should return true for text > 100 characters', () => {
      const text = 'a'.repeat(150);
      
      const result = validateLength(text);
      expect(result).toBe(true);
    });

    it('should return false for text < 100 characters', () => {
      const text = 'a'.repeat(99);
      
      const result = validateLength(text);
      expect(result).toBe(false);
    });

    it('should return false for empty string', () => {
      const result = validateLength('');
      expect(result).toBe(false);
    });

    it('should count actual characters, not bytes', () => {
      const text = '안녕하세요'.repeat(20); // 100 Korean characters
      
      const result = validateLength(text);
      expect(result).toBe(true);
    });
  });

  describe('truncateText', () => {
    it('should not truncate text shorter than max length', () => {
      const text = 'Short text';
      
      const result = truncateText(text, 100);
      expect(result).toBe('Short text');
    });

    it('should truncate text longer than max length', () => {
      const text = 'a'.repeat(3000);
      
      const result = truncateText(text, 2000);
      expect(result).toHaveLength(2000);
    });

    it('should truncate at word boundary when possible', () => {
      const text = 'Hello world this is a test sentence that will be truncated';
      
      const result = truncateText(text, 30);
      expect(result.length).toBeLessThanOrEqual(30);
      expect(result).toBe('Hello world this is a test');
    });

    it('should handle max length of 2000 (512 tokens)', () => {
      const text = 'a'.repeat(3000);
      
      const result = truncateText(text, 2000);
      expect(result).toHaveLength(2000);
    });

    it('should handle Korean text truncation', () => {
      const text = '안녕하세요 '.repeat(500); // ~2500 characters
      
      const result = truncateText(text, 2000);
      expect(result.length).toBeLessThanOrEqual(2000);
    });

    it('should preserve sentence structure when truncating', () => {
      const text = 'First sentence. Second sentence. Third sentence. ' + 'a'.repeat(2000);
      
      const result = truncateText(text, 100);
      expect(result.length).toBeLessThanOrEqual(100);
      expect(result).toBe('First sentence. Second sentence. Third sentence.');
    });
  });
});

describe('Text Analysis Coordination', () => {
  beforeEach(() => {
    // Mock chrome.runtime.sendMessage
    global.chrome = {
      runtime: {
        sendMessage: vi.fn(),
      },
    } as any;
  });

  describe('analyzeContent', () => {
    it('should send text to service worker', async () => {
      const text = 'a'.repeat(100);
      const mockSendMessage = vi.fn((message: any, callback: any) => {
        callback({ success: true, result: { score: 0.8, isAI: true } });
      });
      global.chrome.runtime.sendMessage = mockSendMessage as any;

      await analyzeContent(text);

      expect(mockSendMessage).toHaveBeenCalledWith(
        { type: 'ANALYZE_TEXT', text },
        expect.any(Function)
      );
    });

    it('should return analysis result', async () => {
      const text = 'a'.repeat(100);
      const mockResult = { score: 0.8, isAI: true };
      global.chrome.runtime.sendMessage = vi.fn((message: any, callback: any) => {
        callback({ success: true, result: mockResult });
      }) as any;

      const result = await analyzeContent(text);

      expect(result).toEqual(mockResult);
    });

    it('should handle analysis failure', async () => {
      const text = 'a'.repeat(100);
      global.chrome.runtime.sendMessage = vi.fn((message: any, callback: any) => {
        callback({ success: false, error: 'Analysis failed' });
      }) as any;

      await expect(analyzeContent(text)).rejects.toThrow('Analysis failed');
    });

    it('should handle no response', async () => {
      const text = 'Test content';
      global.chrome.runtime.sendMessage = vi.fn((message: any, callback: any) => {
        callback(undefined);
      }) as any;

      await expect(analyzeContent(text)).rejects.toThrow();
    });

    it('should clean and validate text before sending', async () => {
      const text = '   Test   content   with   extra   spaces   ' + 'a'.repeat(100);
      const mockSendMessage = vi.fn((message: any, callback: any) => {
        callback({ success: true, result: { score: 0.5, isAI: false } });
      });
      global.chrome.runtime.sendMessage = mockSendMessage as any;

      await analyzeContent(text);

      const sentMessage = mockSendMessage.mock.calls[0]?.[0];
      expect(sentMessage?.text).not.toContain('   ');
    });

    it('should truncate long text before sending', async () => {
      const text = 'a'.repeat(5000);
      const mockSendMessage = vi.fn((message: any, callback: any) => {
        callback({ success: true, result: { score: 0.5, isAI: false } });
      });
      global.chrome.runtime.sendMessage = mockSendMessage as any;

      await analyzeContent(text);

      const sentMessage = mockSendMessage.mock.calls[0]?.[0];
      expect(sentMessage?.text.length).toBeLessThanOrEqual(2000);
    });

    it('should reject text shorter than 100 characters', async () => {
      const text = 'Short';

      await expect(analyzeContent(text)).rejects.toThrow('Text too short');
    });
  });
});

describe('Integration: Full Pipeline', () => {
  beforeEach(() => {
    global.chrome = {
      runtime: {
        sendMessage: vi.fn((message, callback) => {
          callback({ success: true, result: { score: 0.7, isAI: true } });
        }),
      },
    } as any;
  });

  it('should process text through full pipeline', async () => {
    // Create element with content
    const div = document.createElement('div');
    div.innerHTML = `
      <p>This is a test article with enough content to pass validation.</p>
      <p>It contains multiple paragraphs and should be processed correctly.</p>
      <pre><code>const x = 1; // This code should be removed</code></pre>
      <p>More content here to ensure we meet the minimum length requirement.</p>
    `;

    // Extract text
    const extracted = extractText(div);
    expect(extracted.length).toBeGreaterThan(0);

    // Clean text
    const cleaned = cleanText(extracted);
    expect(cleaned).not.toContain('const x = 1');

    // Validate length
    const isValid = validateLength(cleaned);
    expect(isValid).toBe(true);

    // Truncate if needed
    const truncated = truncateText(cleaned, 2000);
    expect(truncated.length).toBeLessThanOrEqual(2000);

    // Analyze
    const result = await analyzeContent(truncated);
    expect(result).toHaveProperty('score');
    expect(result).toHaveProperty('isAI');
  });

  it('should handle real-world article content', async () => {
    const div = document.createElement('div');
    div.innerHTML = `
      <h1>How to Build a Chrome Extension</h1>
      <p>Chrome extensions are powerful tools that can enhance your browsing experience.</p>
      <p>In this article, we'll explore how to build a simple extension from scratch.</p>
      <h2>Getting Started</h2>
      <p>First, you need to create a manifest.json file. This file contains metadata about your extension.</p>
      <pre><code>
      {
        "manifest_version": 3,
        "name": "My Extension",
        "version": "1.0"
      }
      </code></pre>
      <p>Next, create your background script and content scripts as needed.</p>
      <p>The background script runs in the background and handles events.</p>
      <p>Content scripts run in the context of web pages and can modify the DOM.</p>
    `;

    const extracted = extractText(div);
    const cleaned = cleanText(extracted);
    const isValid = validateLength(cleaned);
    
    expect(isValid).toBe(true);
    expect(cleaned).not.toContain('{');
    expect(cleaned).not.toContain('manifest_version');
    expect(cleaned).toContain('Chrome extensions');
    expect(cleaned).toContain('Getting Started');

    const result = await analyzeContent(cleaned);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(1);
  });
});
