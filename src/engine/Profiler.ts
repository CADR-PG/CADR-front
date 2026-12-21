export const Profiler = {
  enabled: false,
  samples: {} as Record<string, number[]>,

  record(name: string, ms: number) {
    if (!this.enabled) return;
    (this.samples[name] ??= []).push(ms);
  },

  measure<T>(name: string, fn: () => T): T {
    if (!this.enabled) return fn();
    const t0 = performance.now();
    const result = fn();
    this.record(name, performance.now() - t0);
    return result;
  },

  reset() {
    this.samples = {};
  },

  percentile(values: number[], p: number) {
    const sorted = [...values].sort((a, b) => a - b);
    const i = Math.min(
      sorted.length - 1,
      Math.ceil((p / 100) * sorted.length) - 1,
    );
    return sorted[Math.max(0, i)];
  },

  summary() {
    return Object.entries(this.samples).map(([name, v]) => ({
      name,
      count: v.length,
      mean: v.reduce((a, b) => a + b, 0) / v.length,
      p50: this.percentile(v, 50),
      p95: this.percentile(v, 95),
      p99: this.percentile(v, 99),
      max: Math.max(...v),
    }));
  },

  downloadCsv(filename = 'performance.csv') {
    const rows = [
      'name,mean,p50,p95,p99,max,count',
      ...this.summary().map((s) =>
        [s.name, s.mean, s.p50, s.p95, s.p99, s.max, s.count]
          .map((x) => (typeof x === 'number' ? x.toFixed(3) : x))
          .join(','),
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
  },

  run(filename: string, warmupMs = 5000, durationMs = 30000) {
    this.enabled = false;
    console.log('Warmup...');
    setTimeout(() => {
      this.reset();
      this.enabled = true;
      console.log('Measuring...');
      setTimeout(() => {
        this.enabled = false;
        console.table(this.summary());
        this.downloadCsv(filename);
        console.log('Done');
      }, durationMs);
    }, warmupMs);
  },
};
