import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const STATUS_COLORS = {
  Healthy: '#10b981',
  Warning: '#f59e0b',
  Critical: '#f97316',
  Down: '#ef4444',
};

const NETWORK_COLORS = ['#38bdf8', '#818cf8', '#10b981', '#f59e0b'];

const tooltipStyle = {
  backgroundColor: '#0f172a',
  border: '1px solid rgba(56, 189, 248, 0.35)',
  borderRadius: '8px',
  color: '#f1f5f9',
  fontSize: '12px',
};

export default function OverviewCharts({ dashboard }) {
  if (!dashboard) return null;
  const { status_distribution, network_breakdown, radio_breakdown, signal_quality } = dashboard;

  return (
    <>
      <div className="grid-2">
        {/* Tower Status Donut */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Tower Health Distribution</div>
              <div className="card-subtitle">Cell count & percentage by operational status</div>
            </div>
          </div>
          <div style={{ width: '100%', height: 275 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={status_distribution}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={98}
                  paddingAngle={3}
                >
                  {status_distribution.map((entry) => (
                    <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || '#38bdf8'} />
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
        </div>

        {/* Operator Comparison */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Operator Network Performance</div>
              <div className="card-subtitle">Healthy vs Critical/Down cells per operator</div>
            </div>
          </div>
          <div style={{ width: '100%', height: 275 }}>
            <ResponsiveContainer>
              <BarChart data={network_breakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis dataKey="network" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
                <Bar dataKey="healthy_count" name="Healthy Cells" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="alert_count" name="Critical / Down" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid-2">
        {/* Radio Technology */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Radio Technology Footprint</div>
              <div className="card-subtitle">Cell volume & average throughput across GSM / UMTS / LTE / NR</div>
            </div>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={radio_breakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis dataKey="radio" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Cell Count" radius={[5, 5, 0, 0]}>
                  {radio_breakdown.map((_, idx) => (
                    <Cell key={idx} fill={NETWORK_COLORS[idx % NETWORK_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Signal Quality */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Signal Quality & Average QoE</div>
              <div className="card-subtitle">Distribution across dBm signal tiers</div>
            </div>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={signal_quality}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis dataKey="quality" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Cells" fill="#6366f1" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </>
  );
}
