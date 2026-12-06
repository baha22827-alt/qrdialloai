import { describe, expect, it } from 'vitest';
import { summarizeQrStatistics } from '@/lib/qr-statistics';

const now = Date.parse('2026-12-06T06:32:00Z');
const rows = [
  { scans: 7, created_at: '2026-12-01T00:00:00Z' },
  { scans: 3, created_at: '2026-10-01T00:00:00Z' },
  { scans: 0, created_at: '2026-12-05T00:00:00Z' },
];

describe('Real QR statistics', () => {
  it('counts saved QR codes, not preview renders', () => {
    expect(summarizeQrStatistics(rows, now).codes).toBe(3);
  });
  it('sums recorded scans', () => {
    expect(summarizeQrStatistics(rows, now).scans).toBe(10);
  });
  it('counts only codes with recorded scans', () => {
    expect(summarizeQrStatistics(rows, now).scannedCodes).toBe(2);
  });
  it('counts creations in the last 30 days including the boundary', () => {
    expect(summarizeQrStatistics(rows, now).recentCodes).toBe(2);
    expect(summarizeQrStatistics([
      { scans: 0, created_at: new Date(now - 30 * 86400000).toISOString() },
      { scans: 0, created_at: new Date(now - 30 * 86400000 - 1).toISOString() },
      { scans: 0, created_at: new Date(now + 1).toISOString() },
    ], now).recentCodes).toBe(1);
  });
  it('returns true zeros for an empty account', () => {
    expect(summarizeQrStatistics([], now)).toEqual({ codes: 0, scans: 0, scannedCodes: 0, recentCodes: 0 });
  });
});