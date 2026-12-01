import React from 'react';
import {
  Activity,
  AlertTriangle,
  Banknote,
  Clock,
  RadioTower,
  Signal,
} from 'lucide-react';

function fmtCompact(num) {
  if (num === undefined || num === null) return '0';
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(2)}B`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(2)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return num.toLocaleString();
}

export default function KpiCards({ kpis }) {
  if (!kpis) return null;

  const cards = [
    {
      label: 'Cell Towers (CID)',
      value: fmtCompact(kpis.unique_cids),
      sub: `${kpis.total_records.toLocaleString()} total cell records`,
      icon: RadioTower,
      color: '#38bdf8',
      bg: 'rgba(56, 189, 248, 0.14)',
    },
    {
      label: 'Network Health',
      value: `${kpis.healthy_pct}%`,
      sub: `${fmtCompact(kpis.healthy_count)} healthy • ${fmtCompact(
        kpis.critical_count + kpis.down_count
      )} critical/down`,
      icon: Activity,
      color: '#10b981',
      bg: 'rgba(16, 185, 129, 0.14)',
    },
    {
      label: 'Avg Quality (QoE)',
      value: `${kpis.avg_qoe} / 5.0`,
      sub: `Signal ${kpis.avg_signal_strength} dBm • ${kpis.avg_speed} Mbps`,
      icon: Signal,
      color: '#818cf8',
      bg: 'rgba(129, 140, 248, 0.14)',
    },
    {
      label: 'Avg Drop Rate',
      value: `${kpis.avg_drop_rate}%`,
      sub: `${fmtCompact(kpis.total_calls)} total calls • ${kpis.avg_latency} ms`,
      icon: AlertTriangle,
      color: kpis.avg_drop_rate > 5 ? '#f97316' : '#f59e0b',
      bg: 'rgba(245, 158, 11, 0.14)',
    },
    {
      label: 'Maintenance Cost',
      value: `${fmtCompact(kpis.total_maintenance_cost)} EGP`,
      sub: `Labor ${fmtCompact(kpis.total_labor_cost)} • Parts ${fmtCompact(
        kpis.total_parts_cost
      )}`,
      icon: Banknote,
      color: '#38bdf8',
      bg: 'rgba(14, 165, 233, 0.14)',
    },
    {
      label: 'Total Downtime',
      value: `${fmtCompact(kpis.total_downtime_hours)} hrs`,
      sub: `${fmtCompact(kpis.coverage_gap_count)} coverage gaps (${kpis.coverage_gap_pct}%)`,
      icon: Clock,
      color: '#f43f5e',
      bg: 'rgba(244, 63, 94, 0.14)',
    },
  ];

  return (
    <div className="kpi-grid">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div className="kpi-card" key={c.label}>
            <div className="kpi-header">
              <span>{c.label}</span>
              <div className="kpi-icon" style={{ background: c.bg, color: c.color }}>
                <Icon size={17} />
              </div>
            </div>
            <div className="kpi-value mono">{c.value}</div>
            <div className="kpi-sub">{c.sub}</div>
          </div>
        );
      })}
    </div>
  );
}
