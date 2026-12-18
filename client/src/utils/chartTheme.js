export const CHART_COLORS = {
  teal: '#0f766e',
  tealSoft: 'rgba(15, 118, 110, 0.08)',
  mint: '#059669',
  mintBar: 'rgba(5, 150, 105, 0.78)',
  amber: '#d97706',
  danger: '#dc2626',
  slate: '#475569',
  slateSoft: 'rgba(71, 85, 105, 0.72)',
  grid: 'rgba(148, 163, 184, 0.16)',
  tick: '#64748b',
};

export function createBaseChartOptions({
  yMin,
  yMax,
  beginAtZero = false,
  yTitle = '',
  showLegend = false,
  unit = '',
} = {}) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      legend: {
        display: showLegend,
        position: 'top',
        align: 'end',
        labels: {
          boxWidth: 10,
          boxHeight: 10,
          usePointStyle: true,
          pointStyle: 'circle',
          color: '#475569',
          font: { family: 'Inter, sans-serif', size: 11, weight: '500' },
        },
      },
      tooltip: {
        backgroundColor: '#0f172a',
        titleColor: '#f8fafc',
        bodyColor: '#e2e8f0',
        borderColor: '#1e293b',
        borderWidth: 1,
        padding: 10,
        cornerRadius: 8,
        titleFont: { family: 'Inter, sans-serif', size: 11, weight: '600' },
        bodyFont: { family: 'Inter, sans-serif', size: 12 },
        callbacks: unit
          ? {
              label: (ctx) => `${ctx.dataset.label || ''}: ${ctx.parsed.y} ${unit}`.trim(),
            }
          : undefined,
      },
    },
    scales: {
      y: {
        ...(beginAtZero ? { beginAtZero: true } : {}),
        ...(yMin !== undefined ? { min: yMin } : {}),
        ...(yMax !== undefined ? { max: yMax } : {}),
        title: yTitle
          ? {
              display: true,
              text: yTitle,
              color: CHART_COLORS.tick,
              font: { family: 'Inter, sans-serif', size: 11, weight: '500' },
            }
          : undefined,
        border: { display: false },
        grid: { color: CHART_COLORS.grid },
        ticks: {
          color: CHART_COLORS.tick,
          font: { family: 'Inter, sans-serif', size: 11 },
        },
      },
      x: {
        border: { display: false },
        grid: { display: false },
        ticks: {
          color: CHART_COLORS.tick,
          maxRotation: 20,
          autoSkip: true,
          maxTicksLimit: 8,
          font: { family: 'Inter, sans-serif', size: 11 },
        },
      },
    },
  };
}
