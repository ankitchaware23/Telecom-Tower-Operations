import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const tooltipStyle = {
  backgroundColor: '#0f172a',
  border: '1px solid rgba(56, 189, 248, 0.35)',
  borderRadius: '8px',
  color: '#f1f5f9',
  fontSize: '12px',
};

const MAINT_COLORS = {
  preventive: '#38bdf8',
  predictive: '#f59e0b',
  emergency: '#ef4444',
};

function fmtMillions(val) {
  return `${(val / 1_000_000).toFixed(1)}M`;
}

export default function MaintenanceView({ dashboard }) {
  if (!dashboard) return null;
  const {
    vendor_performance,
    maintenance_types,
    cost_trend,
    priority_distribution,
    root_causes = [],
  } = dashboard;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      <div className="grid-asymmetric">
        {/* Vendor Cost Breakdown */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Maintenance Spend by Vendor (EGP)</div>
              <div className="card-subtitle">Labor cost vs replacement parts cost across contractors</div>
            </div>
          </div>
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <BarChart data={vendor_performance}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis dataKey="vendor" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={fmtMillions} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v) => `${Number(v).toLocaleString()} EGP`}
                />
                <Legend />
                <Bar dataKey="labor_cost" name="Labor Cost (EGP)" stackId="a" fill="#38bdf8" />
                <Bar
                  dataKey="parts_cost"
                  name="Parts Cost (EGP)"
                  stackId="a"
                  fill="#818cf8"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Maintenance Type Breakdown */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Maintenance Strategy Mix</div>
              <div className="card-subtitle">Preventive vs Predictive vs Emergency operations</div>
            </div>
          </div>
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={maintenance_types}
                  dataKey="count"
                  nameKey="type"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={4}
                >
                  {maintenance_types.map((m) => (
                    <Cell key={m.type} fill={MAINT_COLORS[m.type] || '#38bdf8'} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(val, name, props) => [
                    `${val.toLocaleString()} (${props.payload.pct}%)`,
                    name,
                  ]}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-around', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.65rem' }}>
            {priority_distribution.map((p) => (
              <div key={p.priority} style={{ textAlign: 'center' }}>
                <span className={`badge badge-${p.priority.toLowerCase()}`}>{p.priority}</span>
                <div className="mono" style={{ fontSize: '0.9rem', fontWeight: 700, marginTop: 4 }}>
                  {p.count.toLocaleString()}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{p.pct}%</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* New Row: Vendor Downtime & Root Causes */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Downtime Hours by Vendor</div>
              <div className="card-subtitle">Total outage hours attributed to each maintenance contractor</div>
            </div>
          </div>
          <div style={{ width: '100%', height: 270 }}>
            <ResponsiveContainer>
              <BarChart data={vendor_performance}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis dataKey="vendor" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v) => `${Number(v).toLocaleString()} hrs`}
                />
                <Bar dataKey="downtime_hours" name="Downtime Hours" fill="#f43f5e" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Top Field Maintenance Root Causes</div>
              <div className="card-subtitle">Most frequent logged failure & repair categories</div>
            </div>
          </div>
          <div style={{ width: '100%', height: 270 }}>
            <ResponsiveContainer>
              <BarChart data={root_causes} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis type="number" stroke="#94a3b8" fontSize={11} />
                <YAxis type="category" dataKey="cause" stroke="#94a3b8" fontSize={11} width={155} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v, _, props) => [
                    `${Number(v).toLocaleString()} incidents (${props.payload.downtime_hours.toLocaleString()} hrs downtime)`,
                    'Incidents',
                  ]}
                />
                <Bar dataKey="incidents" name="Incidents" fill="#f59e0b" radius={[0, 5, 5, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Cost Trend & Incident Volume Over Time */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Historical Maintenance Cost Trend (EGP)</div>
              <div className="card-subtitle">Annual labor + parts expenditure</div>
            </div>
          </div>
          <div style={{ width: '100%', height: 270 }}>
            <ResponsiveContainer>
              <AreaChart data={cost_trend}>
                <defs>
                  <linearGradient id="costGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis dataKey="year" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={fmtMillions} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v) => `${Number(v).toLocaleString()} EGP`}
                />
                <Area
                  type="monotone"
                  dataKey="total_cost"
                  name="Total Maintenance Cost"
                  stroke="#38bdf8"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#costGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Annual Incident & Downtime Trend</div>
              <div className="card-subtitle">Maintenance events vs cumulative downtime hours by year</div>
            </div>
          </div>
          <div style={{ width: '100%', height: 270 }}>
            <ResponsiveContainer>
              <ComposedChart data={cost_trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis dataKey="year" stroke="#94a3b8" fontSize={12} />
                <YAxis yAxisId="left" stroke="#818cf8" fontSize={11} />
                <YAxis yAxisId="right" orientation="right" stroke="#f43f5e" fontSize={11} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
                <Bar yAxisId="left" dataKey="incidents" name="Maintenance Events" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Line yAxisId="right" type="monotone" dataKey="downtime_hours" name="Downtime Hours" stroke="#f43f5e" strokeWidth={2.5} dot={{ r: 3 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Vendor Downtime Leaderboard */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Vendor SLA & Downtime Leaderboard</div>
            <div className="card-subtitle">Cumulative downtime hours, tower volume, and drop rate per vendor</div>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Vendor</th>
                <th>Assigned Cells</th>
                <th>Labor Cost (EGP)</th>
                <th>Parts Cost (EGP)</th>
                <th>Total Cost (EGP)</th>
                <th>Downtime Hours</th>
                <th>Avg Drop Rate</th>
              </tr>
            </thead>
            <tbody>
              {vendor_performance.map((v) => (
                <tr key={v.vendor}>
                  <td style={{ fontWeight: 700 }}>{v.vendor}</td>
                  <td className="mono">{v.tower_count.toLocaleString()}</td>
                  <td className="mono">{v.labor_cost.toLocaleString()}</td>
                  <td className="mono">{v.parts_cost.toLocaleString()}</td>
                  <td className="mono" style={{ color: '#38bdf8', fontWeight: 600 }}>
                    {v.total_cost.toLocaleString()}
                  </td>
                  <td className="mono">{v.downtime_hours.toLocaleString()} hrs</td>
                  <td className="mono">{v.avg_drop_rate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
