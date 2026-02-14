import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';

describe('manifest.json', () => {
  it('should exist and be valid JSON', () => {
    const manifestPath = join(process.cwd(), 'manifest.json');
    const manifestContent = readFileSync(manifestPath, 'utf-8');
    
    expect(() => JSON.parse(manifestContent)).not.toThrow();
  });

  it('should be Manifest V3 format', () => {
    const manifestPath = join(process.cwd(), 'manifest.json');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
    
    expect(manifest.manifest_version).toBe(3);
  });

  it('should have required fields', () => {
    const manifestPath = join(process.cwd(), 'manifest.json');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
    
    expect(manifest.name).toBeDefined();
    expect(manifest.version).toBeDefined();
    expect(manifest.description).toBeDefined();
  });

  it('should have service worker background script', () => {
    const manifestPath = join(process.cwd(), 'manifest.json');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
    
    expect(manifest.background).toBeDefined();
    expect(manifest.background.service_worker).toBeDefined();
    expect(manifest.background.type).toBe('module');
  });

  it('should have content scripts configuration', () => {
    const manifestPath = join(process.cwd(), 'manifest.json');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
    
    expect(manifest.content_scripts).toBeDefined();
    expect(Array.isArray(manifest.content_scripts)).toBe(true);
    expect(manifest.content_scripts.length).toBeGreaterThan(0);
  });

  it('should have required permissions', () => {
    const manifestPath = join(process.cwd(), 'manifest.json');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
    
    const requiredPermissions = ['activeTab', 'storage', 'offscreen', 'scripting', 'permissions'];
    
    expect(manifest.permissions).toBeDefined();
    expect(Array.isArray(manifest.permissions)).toBe(true);
    
    requiredPermissions.forEach(permission => {
      expect(manifest.permissions).toContain(permission);
    });
  });

  it('should have host_permissions for target sites', () => {
    const manifestPath = join(process.cwd(), 'manifest.json');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
    
    const requiredHosts = [
      'https://medium.com/*',
      'https://*.tistory.com/*',
      'https://blog.naver.com/*',
      'https://cafe.naver.com/*',
      'https://velog.io/*',
      'https://brunch.co.kr/*',
      'https://*.kakao.com/*',
      'https://*.wordpress.com/*'
    ];
    
    expect(manifest.host_permissions).toBeDefined();
    expect(Array.isArray(manifest.host_permissions)).toBe(true);
    
    requiredHosts.forEach(host => {
      expect(manifest.host_permissions).toContain(host);
    });
  });

  it('should define optional host permissions for custom sites', () => {
    const manifestPath = join(process.cwd(), 'manifest.json');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));

    expect(Array.isArray(manifest.optional_host_permissions)).toBe(true);
    expect(manifest.optional_host_permissions).toContain('https://*/*');
    expect(manifest.optional_host_permissions).toContain('http://*/*');
  });

  it('should have action (popup) configuration', () => {
    const manifestPath = join(process.cwd(), 'manifest.json');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
    
    expect(manifest.action).toBeDefined();
    expect(manifest.action.default_popup).toBeDefined();
  });
});
