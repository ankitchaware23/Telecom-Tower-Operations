import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Database,
  LayoutDashboard,
  RadioTower,
  RotateCcw,
  Table2,
  Wrench,
} from 'lucide-react';
import { api } from './api/client';
import KpiCards from './components/KpiCards';
import EgyptTowerMap from './components/EgyptTowerMap';
import OverviewCharts from './components/OverviewCharts';
import MaintenanceView from './components/MaintenanceView';
import TowerExplorer, { TowerDetailModal } from './components/TowerExplorer';
import PipelineSchemaView from './components/PipelineSchemaView';

const DEFAULT_FILTERS = {
  network: 'All',
  radio: 'All',
  tower_status: 'All',
  vendor: 'All',
  maintenance_type: 'All',
  year: 'All',
};

const TABS = [
  { id: 'overview', label: 'NOC Overview', icon: LayoutDashboard },
  { id: 'maintenance', label: 'Maintenance & Vendors', icon: Wrench },
  { id: 'explorer', label: 'Tower Explorer', icon: Table2 },
  { id: 'pipeline', label: 'ETL & Star Schema', icon: Database },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [filterOptions, setFilterOptions] = useState(null);
  const [health, setHealth] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [mapData, setMapData] = useState(null);
  const [selectedTower, setSelectedTower] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadMetadata = useCallback(async () => {
    try {
      const [h, f] = await Promise.all([api.getHealth(), api.getFilters()]);
      setHealth(h);
      setFilterOptions(f);
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const loadDashboardData = useCallback(async (currentFilters) => {
    setLoading(true);
    try {
      const [dash, map] = await Promise.all([
        api.getDashboard(currentFilters),
        api.getMapTowers(currentFilters, 650),
      ]);
      setDashboard(dash);
      setMapData(map);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    loadDashboardData(filters);
  }, [filters, loadDashboardData]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  const networks = ['All', ...(filterOptions?.networks || ['Etisalat', 'Orange', 'Vodafone', 'WE'])];

  return (
    <div className="app-shell">
      {/* Top Command Bar */}
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            <RadioTower size={21} />
          </div>
          <div>
            <div className="brand-title">
              TOWER PULSE <span style={{ color: '#38bdf8', fontWeight: 600 }}>| EGYPT NOC</span>
            </div>
            <div className="brand-sub">Telecom Tower Operations & Telemetry Intelligence</div>
          </div>
        </div>

        <nav className="nav-tabs">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                className={`nav-tab ${activeTab === t.id ? 'active' : ''}`}
                onClick={() => setActiveTab(t.id)}
              >
                <Icon size={15} />
                {t.label}
              </button>
            );
          })}
        </nav>

        <div className={`status-pill ${error ? 'offline' : ''}`}>
          <span className="pulse-dot" />
          {error
            ? 'Backend Offline'
            : health
            ? `${health.total_rows.toLocaleString()} Cells • Live`
            : 'Connecting...'}
        </div>
      </header>

      <main className="main-content">
        {/* Global Filter Bar */}
        {activeTab !== 'pipeline' && (
          <section className="filter-bar">
            <div className="network-pills">
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 700, marginRight: 6, textTransform: 'uppercase' }}>
                Operator:
              </span>
              {networks.map((net) => (
                <button
                  key={net}
                  className={`pill-btn ${filters.network === net ? 'active' : ''}`}
                  onClick={() => updateFilter('network', net)}
                >
                  {net}
                </button>
              ))}
            </div>

            <div className="filter-selects">
              <div className="select-group">
                <label>Radio</label>
                <select
                  className="select-input"
                  value={filters.radio}
                  onChange={(e) => updateFilter('radio', e.target.value)}
                >
                  <option value="All">All Radios</option>
                  {(filterOptions?.radios || ['GSM', 'UMTS', 'LTE', 'NR']).map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>

              <div className="select-group">
                <label>Tower Status</label>
                <select
                  className="select-input"
                  value={filters.tower_status}
                  onChange={(e) => updateFilter('tower_status', e.target.value)}
                >
                  <option value="All">All Statuses</option>
                  {(filterOptions?.tower_statuses || ['Healthy', 'Warning', 'Critical', 'Down']).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div className="select-group">
                <label>Vendor</label>
                <select
                  className="select-input"
                  value={filters.vendor}
                  onChange={(e) => updateFilter('vendor', e.target.value)}
                >
                  <option value="All">All Vendors</option>
                  {(filterOptions?.vendors || []).map((v) => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              </div>

              <div className="select-group">
                <label>Maintenance</label>
                <select
                  className="select-input"
                  value={filters.maintenance_type}
                  onChange={(e) => updateFilter('maintenance_type', e.target.value)}
                >
                  <option value="All">All Types</option>
                  {(filterOptions?.maintenance_types || ['preventive', 'predictive', 'emergency']).map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              <div className="select-group">
                <label>Year</label>
                <select
                  className="select-input"
                  value={filters.year}
                  onChange={(e) => updateFilter('year', e.target.value)}
                >
                  <option value="All">All Years</option>
                  {(filterOptions?.years || []).map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>

              <button className="btn-secondary" onClick={resetFilters} style={{ marginTop: 14 }}>
                <RotateCcw size={13} /> Reset
              </button>
            </div>
          </section>
        )}

        {loading && <div className="loading-bar" />}

        {error && (
          <div className="card" style={{ borderColor: 'rgba(239, 68, 68, 0.4)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#f87171', fontWeight: 600 }}>
              <Activity size={18} />
              Unable to reach backend API ({error}). Start the Python backend with:
              <code className="mono" style={{ background: '#0f1623', padding: '0.25rem 0.5rem', borderRadius: 4 }}>
                .\venv\Scripts\python.exe backend\server.py
              </code>
            </div>
          </div>
        )}

        {activeTab === 'overview' && dashboard && (
          <>
            <KpiCards kpis={dashboard.kpis} />
            <EgyptTowerMap mapData={mapData} onSelectTower={setSelectedTower} />
            <OverviewCharts dashboard={dashboard} />
          </>
        )}

        {activeTab === 'maintenance' && dashboard && (
          <>
            <KpiCards kpis={dashboard.kpis} />
            <MaintenanceView dashboard={dashboard} />
          </>
        )}

        {activeTab === 'explorer' && (
          <TowerExplorer filters={filters} onSelectTower={setSelectedTower} />
        )}

        {activeTab === 'pipeline' && (
          <PipelineSchemaView
            health={health}
            onPipelineComplete={() => {
              loadMetadata();
              loadDashboardData(filters);
            }}
          />
        )}
      </main>

      <TowerDetailModal tower={selectedTower} onClose={() => setSelectedTower(null)} />
    </div>
  );
}
