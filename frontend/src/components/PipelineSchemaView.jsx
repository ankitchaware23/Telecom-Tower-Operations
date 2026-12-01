import React, { useState } from 'react';
import { Database, GitBranch, Play, RefreshCw, Server } from 'lucide-react';
import { api } from '../api/client';

const STAR_SCHEMA = [
  {
    name: 'Fact_Cell_Performance',
    role: 'Central Fact Table',
    color: '#38bdf8',
    fields: [
      'fact_id (PK)',
      'tower_id (FK)',
      'network_id (FK)',
      'maintenance_id (FK)',
      'date_id (FK)',
      'total_calls, drop_calls, drop_rate',
      'avg_load, signal_strength, speed, latency, QoE',
      'labor_cost, parts_cost, downtime_hours',
    ],
  },
  {
    name: 'Dim_Network',
    role: 'Operator & Radio Dimension',
    color: '#10b981',
    fields: ['network_id (PK)', 'radio (GSM/UMTS/LTE/NR)', 'mcc, mnc', 'network_name', 'country (Egypt)'],
  },
  {
    name: 'Dim_Tower',
    role: 'Geospatial & Health Dimension',
    color: '#818cf8',
    fields: ['tower_id (PK)', 'cid, tac', 'lon, lat, range', 'coverage_gap', 'tower_stat (Healthy/Warning/Critical/Down)'],
  },
  {
    name: 'Dim_Maintenance',
    role: 'Vendor & SLA Dimension',
    color: '#f59e0b',
    fields: ['maintenance_id (PK)', 'vendor', 'maintenance_type', 'priority (P1/P2/P3)', 'signal_qua'],
  },
  {
    name: 'Dim_Date',
    role: 'Temporal Dimension',
    color: '#f43f5e',
    fields: ['date_id (PK)', 'full_date', 'year, month, day', 'is_weekend'],
  },
];

export default function PipelineSchemaView({ health, onPipelineComplete }) {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleRunPipeline = async () => {
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const res = await api.runPipeline();
      setResult(res);
      if (onPipelineComplete) onPipelineComplete();
    } catch (err) {
      setError(err.message);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap' }}>
          <div>
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <GitBranch size={18} color="#38bdf8" />
              Python OOP ETL Pipeline & Backend Sync
            </div>
            <div className="card-subtitle">
              Orchestrates Extract → Transform (KPIs & Classifications) → Load (CSV & Star Schema)
            </div>
          </div>
          <button className="btn-primary" onClick={handleRunPipeline} disabled={running}>
            {running ? <RefreshCw size={15} className="spin" /> : <Play size={15} />}
            {running ? 'Running ETL Pipeline...' : 'Run Sample ETL Pipeline'}
          </button>
        </div>

        <div className="grid-3">
          <div className="detail-item">
            <div className="detail-label">1. Extract (`src/extract.py`)</div>
            <div className="detail-val">Ingests raw Africa tower CSV with validation</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">2. Transform (`src/transform.py`)</div>
            <div className="detail-val">Filters Egypt, computes Drop Rate, QoE, P1-P3 & costs</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">3. Load (`src/load.py` & SQL)</div>
            <div className="detail-val">
              Active: <span className="mono">{health?.dataset || '—'}</span> ({health?.total_rows?.toLocaleString() || 0} rows)
            </div>
          </div>
        </div>

        {result && (
          <div
            style={{
              padding: '0.75rem 1rem',
              borderRadius: 8,
              background: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              color: '#34d399',
              fontSize: '0.84rem',
            }}
          >
            Pipeline completed in <strong>{result.elapsed_seconds}s</strong> — processed{' '}
            <strong>{result.processed_sample_rows.toLocaleString()}</strong> sample rows; active store reloaded ({result.active_rows.toLocaleString()} rows).
          </div>
        )}

        {error && (
          <div
            style={{
              padding: '0.75rem 1rem',
              borderRadius: 8,
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#f87171',
              fontSize: '0.84rem',
            }}
          >
            Pipeline error: {error}
          </div>
        )}
      </div>

      {/* Star Schema Cards */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Database size={18} color="#818cf8" />
              Kimball Star Schema (`TowerPulseDB`)
            </div>
            <div className="card-subtitle">
              Defined in `sql_scripts/02_Create_Star_Schema_Tables.sql` for SQL Server 2019 & BI analytics
            </div>
          </div>
        </div>

        <div className="kpi-grid">
          {STAR_SCHEMA.map((tbl) => (
            <div
              key={tbl.name}
              className="detail-item"
              style={{ borderTop: `3px solid ${tbl.color}`, padding: '0.9rem' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.88rem' }}>
                <Server size={14} color={tbl.color} />
                <span className="mono">{tbl.name}</span>
              </div>
              <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0.6rem' }}>
                {tbl.role}
              </div>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.28rem', fontSize: '0.76rem', color: '#cbd5e1' }}>
                {tbl.fields.map((f) => (
                  <li key={f} className="mono">• {f}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
