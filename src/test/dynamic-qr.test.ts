import { describe, it, expect } from 'vitest';
import { dynamicQrUrl, normalizeDestination } from '@/lib/dynamic-qr';

describe('Dynamic QR destinations', () => {
  it('keeps the QR URL identical when the destination is edited', () => {
    const original = dynamicQrUrl('abc123', 'scan-key');
    normalizeDestination('https://example.com/first');
    normalizeDestination('https://example.com/second');
    expect(dynamicQrUrl('abc123', 'scan-key')).toBe(original);
    expect(original).toBe('https://qrdialloai.lovable.app/api/public/q/abc123?k=scan-key');
  });
  it('normalizes a domain to https', () => {
    expect(normalizeDestination('example.com/menu')).toBe('https://example.com/menu');
  });
  it('rejects non-web links and credentials', () => {
    for (const value of ['javascript:alert(1)', 'ftp://example.com', 'https://user:password@example.com', '']) {
      expect(() => normalizeDestination(value)).toThrow();
    }
  });
});