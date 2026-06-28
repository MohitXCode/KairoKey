// Shared type for per-key heatmap statistics
// Used by both /api/key-heatmap/route.ts and components/dashboard/keyboard-heatmap.tsx
export interface KeyStats {
  char:      string;
  hits:      number;
  misses:    number;
  avgLatMs:  number;
  errorRate: number;
}
