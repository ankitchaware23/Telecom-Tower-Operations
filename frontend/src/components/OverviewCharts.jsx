import React from 'react';
import {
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

const STATUS_COLORS = {
  Healthy: '#10b981',
  Warning: '#f59e0b',
  Critical: '#f97316',
  Down: '#ef4444',
};

const NETWORK_COLORS = ['#38bdf8', '#818cf8', '#10b981', '#f59e0b'];
const DROP_BUCKET_COLORS = ['#10b981', '#38bdf8', '#f59e0b', '#fb923c', '#f97316', '#ef4444'];

const tooltipStyle = {
  backgroundColor: '#0f172a',
  border: '1px solid rgba(56, 189, 248, 0.35)',
  borderRadius: '8px',
  color: '#f1f5f9',
  fontSize: '12px',
};

export default function OverviewCharts({ dashboard }) {
  if (!dashboard) return null;
  const {
    status_distribution,
    network_breakdown,
    radio_breakdown,
    signal_quality,
    coverage_gaps_by_network = [],
    drop_rate_buckets = [],
  } = dashboard;

  return (
    <>
      <div className="grid-2">
        {/* 1. Tower Status Donut */}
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

        {/* 2. Operator Comparison */}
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
        {/* 3. Radio Technology Footprint */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Radio Technology Footprint</div>
              <div className="card-subtitle">Cell volume across GSM / UMTS / LTE / NR</div>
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

        {/* 4. Speed vs Latency by Radio */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Throughput vs. Latency by Radio</div>
              <div className="card-subtitle">Avg download speed (Mbps) vs network latency (ms)</div>
            </div>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <ComposedChart data={radio_breakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis dataKey="radio" stroke="#94a3b8" fontSize={12} />
                <YAxis yAxisId="left" stroke="#38bdf8" fontSize={12} unit=" Mbps" />
                <YAxis yAxisId="right" orientation="right" stroke="#f59e0b" fontSize={12} unit=" ms" />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
                <Bar yAxisId="left" dataKey="avg_speed" name="Avg Speed (Mbps)" fill="#38bdf8" radius={[5, 5, 0, 0]} />
                <Line yAxisId="right" type="monotone" dataKey="avg_latency" name="Avg Latency (ms)" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 4 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid-2">
        {/* 5. Signal Quality & Average QoE */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Signal Quality & Average QoE</div>
              <div className="card-subtitle">Cell count and mean QoE score across signal tiers</div>
            </div>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <ComposedChart data={signal_quality}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis dataKey="quality" stroke="#94a3b8" fontSize={12} />
                <YAxis yAxisId="left" stroke="#818cf8" fontSize={12} />
                <YAxis yAxisId="right" orientation="right" domain={[0, 5]} stroke="#10b981" fontSize={12} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
                <Bar yAxisId="left" dataKey="count" name="Cells" fill="#6366f1" radius={[5, 5, 0, 0]} />
                <Line yAxisId="right" type="monotone" dataKey="avg_qoe" name="Avg QoE (/5)" stroke="#10b981" strokeWidth={2.5} dot={{ r: 4 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 6. Operator QoE vs Drop Rate */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Operator QoE vs. Call Drop Rate</div>
              <div className="card-subtitle">Customer experience (QoE) compared to drop rate (%)</div>
            </div>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <ComposedChart data={network_breakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis dataKey="network" stroke="#94a3b8" fontSize={12} />
                <YAxis yAxisId="left" domain={[0, 5]} stroke="#10b981" fontSize={12} />
                <YAxis yAxisId="right" orientation="right" stroke="#ef4444" fontSize={12} unit="%" />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
                <Bar yAxisId="left" dataKey="avg_qoe" name="Avg QoE (/5)" fill="#10b981" radius={[5, 5, 0, 0]} />
                <Line yAxisId="right" type="monotone" dataKey="avg_drop_rate" name="Avg Drop Rate (%)" stroke="#ef4444" strokeWidth={2.5} dot={{ r: 4 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid-2">
        {/* 7. Drop Rate Severity Distribution */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Drop Rate Severity Distribution</div>
              <div className="card-subtitle">Cell volume across call-drop percentage bands</div>
            </div>
          </div>
          <div style={{ width: '100%', height: 250 }}>
            <ResponsiveContainer>
              <BarChart data={drop_rate_buckets}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis dataKey="bucket" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Cells" radius={[5, 5, 0, 0]}>
                  {drop_rate_buckets.map((_, idx) => (
                    <Cell key={idx} fill={DROP_BUCKET_COLORS[idx % DROP_BUCKET_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 8. Coverage Gaps by Operator */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Coverage Gap Hotspots by Operator</div>
              <div className="card-subtitle">Cells exceeding 2,000m range threshold requiring densification</div>
            </div>
          </div>
          <div style={{ width: '100%', height: 250 }}>
            <ResponsiveContainer>
              <BarChart data={coverage_gaps_by_network} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis type="number" stroke="#94a3b8" fontSize={12} />
                <YAxis type="category" dataKey="network" stroke="#94a3b8" fontSize={12} width={85} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(val, _, props) => [
                    `${Number(val).toLocaleString()} cells (${props.payload.gap_pct}%)`,
                    'Coverage Gaps',
                  ]}
                />
                <Bar dataKey="gap_cells" name="Coverage Gap Cells" fill="#f97316" radius={[0, 5, 5, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </>
  );
}
