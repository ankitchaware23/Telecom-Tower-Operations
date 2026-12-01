import React, { useMemo, useState } from 'react';
import { MapPin } from 'lucide-react';

const STATUS_COLORS = {
  Healthy: '#10b981',
  Warning: '#f59e0b',
  Critical: '#f97316',
  Down: '#ef4444',
};

const EGYPT_CITIES = [
  { name: 'Alexandria', lat: 31.2001, lon: 29.9187 },
  { name: 'Cairo', lat: 30.0444, lon: 31.2357 },
  { name: 'Port Said', lat: 31.2653, lon: 32.3019 },
  { name: 'Suez', lat: 29.9668, lon: 32.5498 },
  { name: 'Asyut', lat: 27.1809, lon: 31.1837 },
  { name: 'Hurghada', lat: 27.2579, lon: 33.8116 },
  { name: 'Luxor', lat: 25.6872, lon: 32.6396 },
  { name: 'Aswan', lat: 24.0889, lon: 32.8998 },
  { name: 'Marsa Matruh', lat: 31.3543, lon: 27.2373 },
];

// Egypt bounding box
const MIN_LON = 24.5;
const MAX_LON = 36.2;
const MIN_LAT = 22.0;
const MAX_LAT = 32.0;

function project(lat, lon, width, height) {
  const padX = 28;
  const padY = 24;
  const x = padX + ((lon - MIN_LON) / (MAX_LON - MIN_LON)) * (width - padX * 2);
  const y = padY + ((MAX_LAT - lat) / (MAX_LAT - MIN_LAT)) * (height - padY * 2);
  return { x, y };
}

export default function EgyptTowerMap({ mapData, onSelectTower }) {
  const [hovered, setHovered] = useState(null);
  const width = 720;
  const height = 360;

  const points = useMemo(() => {
    if (!mapData?.towers) return [];
    return mapData.towers
      .filter((t) => t.lat >= MIN_LAT && t.lat <= MAX_LAT && t.lon >= MIN_LON && t.lon <= MAX_LON)
      .map((t) => ({
        ...t,
        ...project(t.lat, t.lon, width, height),
      }));
  }, [mapData]);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <MapPin size={17} color="#38bdf8" />
            Egypt Geospatial Tower Distribution
          </div>
          <div className="card-subtitle">
            Showing {mapData?.returned?.toLocaleString() || 0} sampled towers out of{' '}
            {mapData?.total_matching?.toLocaleString() || 0} matching cells
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', fontSize: '0.75rem' }}>
          {Object.entries(STATUS_COLORS).map(([status, color]) => (
            <span key={status} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#cbd5e1' }}>
              <span style={{ width: 9, height: 9, borderRadius: '50%', background: color }} />
              {status}
            </span>
          ))}
        </div>
      </div>

      <div className="map-container" onMouseLeave={() => setHovered(null)}>
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: '100%' }}>
          {/* Subtle lat/lon grid */}
          {[24, 26, 28, 30].map((lat) => {
            const { y } = project(lat, MIN_LON, width, height);
            return (
              <line
                key={`lat-${lat}`}
                x1={0}
                y1={y}
                x2={width}
                y2={y}
                stroke="rgba(148,163,184,0.08)"
                strokeDasharray="4 4"
              />
            );
          })}
          {[26, 28, 30, 32, 34].map((lon) => {
            const { x } = project(MIN_LAT, lon, width, height);
            return (
              <line
                key={`lon-${lon}`}
                x1={x}
                y1={0}
                x2={x}
                y2={height}
                stroke="rgba(148,163,184,0.08)"
                strokeDasharray="4 4"
              />
            );
          })}

          {/* Approximate Nile River curve for visual context */}
          <path
            d={`M ${project(22.2, 31.3, width, height).x} ${project(22.2, 31.3, width, height).y}
                Q ${project(25.7, 32.6, width, height).x} ${project(25.7, 32.6, width, height).y},
                  ${project(28.0, 30.8, width, height).x} ${project(28.0, 30.8, width, height).y}
                T ${project(30.1, 31.2, width, height).x} ${project(30.1, 31.2, width, height).y}`}
            fill="none"
            stroke="rgba(56, 189, 248, 0.16)"
            strokeWidth="2.5"
          />

          {/* City reference labels */}
          {EGYPT_CITIES.map((city) => {
            const { x, y } = project(city.lat, city.lon, width, height);
            return (
              <g key={city.name}>
                <circle cx={x} cy={y} r={2} fill="rgba(226,232,240,0.45)" />
                <text
                  x={x + 5}
                  y={y + 3}
                  fill="rgba(148, 163, 184, 0.72)"
                  fontSize="10"
                  fontFamily="Inter, sans-serif"
                >
                  {city.name}
                </text>
              </g>
            );
          })}

          {/* Tower Points */}
          {points.map((pt, idx) => {
            const color = STATUS_COLORS[pt.tower_status] || '#38bdf8';
            const isAlert = pt.tower_status === 'Down' || pt.tower_status === 'Critical';
            return (
              <circle
                key={`${pt.cid}-${idx}`}
                cx={pt.x}
                cy={pt.y}
                r={isAlert ? 3.8 : 2.8}
                fill={color}
                fillOpacity={isAlert ? 0.9 : 0.65}
                stroke={hovered?.cid === pt.cid ? '#ffffff' : 'none'}
                strokeWidth={1.5}
                style={{ cursor: 'pointer' }}
                onMouseEnter={() => setHovered(pt)}
                onClick={() => onSelectTower && onSelectTower(pt)}
              />
            );
          })}
        </svg>

        {hovered && (
          <div
            className="map-tooltip"
            style={{
              left: `${Math.min(72, (hovered.x / width) * 100 + 2)}%`,
              top: `${Math.min(62, (hovered.y / height) * 100 + 2)}%`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <strong className="mono">CID #{hovered.cid}</strong>
              <span className={`badge badge-${hovered.tower_status.toLowerCase()}`}>
                {hovered.tower_status}
              </span>
            </div>
            <div style={{ color: '#94a3b8' }}>
              {hovered.network} • {hovered.radio} • {hovered.priority}
            </div>
            <div style={{ marginTop: 4 }}>
              Drop Rate: <strong>{hovered.drop_rate}%</strong> | QoE: <strong>{hovered.qoe}</strong>
            </div>
            <div style={{ color: '#94a3b8', marginTop: 2 }}>
              Vendor: {hovered.vendor} ({hovered.maintenance_type})
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
