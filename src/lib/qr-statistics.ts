export type QrStatisticsRow = { scans: number; created_at: string };

export function summarizeQrStatistics(rows: QrStatisticsRow[], now = Date.now()) {
  const since = now - 30 * 24 * 60 * 60 * 1000;
  return {
    codes: rows.length,
    scans: rows.reduce((total, row) => total + row.scans, 0),
    scannedCodes: rows.filter(row => row.scans > 0).length,
    recentCodes: rows.filter(row => {
      const created = Date.parse(row.created_at);
      return created >= since && created <= now;
    }).length,
  };
}