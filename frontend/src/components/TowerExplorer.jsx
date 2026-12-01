import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { api } from '../api/client';

export function TowerDetailModal({ tower, onClose }) {
  if (!tower) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <div>
            <div className="card-title mono">Cell Tower CID #{tower.cid}</div>
            <div className="card-subtitle">
              {tower.network} • {tower.radio} • TAC {tower.tac}
            </div>
          </div>
          <button className="btn-secondary" onClick={onClose}>
            <X size={15} /> Close
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.85rem' }}>
          <span className={`badge badge-${tower.tower_status.toLowerCase()}`}>
            {tower.tower_status}
          </span>
          <span className={`badge badge-${(tower.priority || 'P3').toLowerCase()}`}>
            Priority {tower.priority}
          </span>
          <span className="badge" style={{ background: 'rgba(148,163,184,0.14)', color: '#cbd5e1' }}>
            {tower.signal_quality}
          </span>
        </div>

        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Coordinates (Lat / Lon)</div>
            <div className="detail-val mono">
              {Number(tower.lat).toFixed(4)}, {Number(tower.lon).toFixed(4)}
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Coverage Range</div>
            <div className="detail-val mono">
              {Number(tower.range).toLocaleString()} m {tower.coverage_gap ? '(Gap)' : ''}
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Drop Rate / QoE</div>
            <div className="detail-val mono">
              {tower.drop_rate}% • QoE {tower.qoe}/5.0
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Signal / Speed / Latency</div>
            <div className="detail-val mono">
              {tower.signal_strength ?? '—'} dBm • {tower.speed ?? '—'} Mbps • {tower.latency ?? '—'} ms
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Vendor & Maintenance</div>
            <div className="detail-val">
              {tower.vendor} ({tower.maintenance_type})
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Cost & Downtime</div>
            <div className="detail-val mono">
              {Number(tower.labor_cost_egp || 0).toLocaleString()} EGP • {tower.downtime_hours} hrs
            </div>
          </div>
        </div>

        {tower.notes && (
          <div className="detail-item" style={{ marginTop: '0.75rem' }}>
            <div className="detail-label">Field Engineer Notes</div>
            <div className="detail-val" style={{ fontWeight: 500 }}>
              {tower.notes}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TowerExplorer({ filters, onSelectTower }) {
  const [data, setData] = useState({ page: 1, total_pages: 1, total: 0, items: [] });
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState('drop_rate');
  const [sortDir, setSortDir] = useState('desc');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [filters]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getTowers({
        ...filters,
        search: debouncedSearch,
        page,
        page_size: 15,
        sort_by: sortBy,
        sort_dir: sortDir,
      })
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters, debouncedSearch, page, sortBy, sortDir]);

  const toggleSort = (col) => {
    if (sortBy === col) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(col);
      setSortDir('desc');
    }
  };

  return (
    <div className="card">
      <div className="card-header" style={{ flexWrap: 'wrap' }}>
        <div>
          <div className="card-title">Cell Tower Explorer</div>
          <div className="card-subtitle">
            {data.total.toLocaleString()} matching records • Click any row to inspect full telemetry
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={14}
              style={{ position: 'absolute', left: 10, top: 10, color: '#64748b' }}
            />
            <input
              type="text"
              className="text-input"
              placeholder="Search CID, vendor, notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 30, width: 240 }}
            />
          </div>
        </div>
      </div>

      {loading && <div className="loading-bar" />}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th onClick={() => toggleSort('cid')} style={{ cursor: 'pointer' }}>CID</th>
              <th onClick={() => toggleSort('network')} style={{ cursor: 'pointer' }}>Operator</th>
              <th onClick={() => toggleSort('radio')} style={{ cursor: 'pointer' }}>Radio</th>
              <th onClick={() => toggleSort('tower_status')} style={{ cursor: 'pointer' }}>Status</th>
              <th onClick={() => toggleSort('priority')} style={{ cursor: 'pointer' }}>Priority</th>
              <th onClick={() => toggleSort('drop_rate')} style={{ cursor: 'pointer' }}>Drop Rate</th>
              <th onClick={() => toggleSort('qoe')} style={{ cursor: 'pointer' }}>QoE</th>
              <th onClick={() => toggleSort('signal_strength')} style={{ cursor: 'pointer' }}>Signal</th>
              <th>Vendor</th>
              <th>Type</th>
              <th onClick={() => toggleSort('downtime_hours')} style={{ cursor: 'pointer' }}>Downtime</th>
              <th onClick={() => toggleSort('labor_cost_egp')} style={{ cursor: 'pointer' }}>Labor (EGP)</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((row, i) => (
              <tr key={`${row.id}-${row.cid}-${i}`} onClick={() => onSelectTower(row)}>
                <td className="mono" style={{ fontWeight: 600 }}>{row.cid}</td>
                <td>{row.network}</td>
                <td className="mono">{row.radio}</td>
                <td>
                  <span className={`badge badge-${row.tower_status.toLowerCase()}`}>
                    {row.tower_status}
                  </span>
                </td>
                <td>
                  <span className={`badge badge-${row.priority.toLowerCase()}`}>
                    {row.priority}
                  </span>
                </td>
                <td className="mono">{row.drop_rate}%</td>
                <td className="mono">{row.qoe}</td>
                <td className="mono">{row.signal_strength} dBm</td>
                <td>{row.vendor}</td>
                <td style={{ textTransform: 'capitalize' }}>{row.maintenance_type}</td>
                <td className="mono">{row.downtime_hours}h</td>
                <td className="mono">{Number(row.labor_cost_egp).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.4rem' }}>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          Page {data.page} of {data.total_pages.toLocaleString()}
        </span>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn-secondary"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft size={15} /> Prev
          </button>
          <button
            className="btn-secondary"
            disabled={page >= data.total_pages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
