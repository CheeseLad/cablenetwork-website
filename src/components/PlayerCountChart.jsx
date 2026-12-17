import React, { useMemo, useState, useRef, useCallback } from 'react';
import playerCountsData from '../data/playerCounts.json';

const HOUR_MS = 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * HOUR_MS;
const DEFAULT_INTERVAL_HOURS = 4;

const CHART_WIDTH = 900;
const CHART_HEIGHT = 320;
const PADDING = { top: 20, right: 20, bottom: 44, left: 46 };
const PLOT_WIDTH = CHART_WIDTH - PADDING.left - PADDING.right;
const PLOT_HEIGHT = CHART_HEIGHT - PADDING.top - PADDING.bottom;

const parseTimestamp = (ts) => {
  if (!ts) return NaN;
  const normalized = ts.includes('T') ? ts : ts.replace(' ', 'T');
  return new Date(normalized).getTime();
};

const getBucketStart = (ms, intervalHours) => {
  const intervalMs = intervalHours * HOUR_MS;
  if (intervalHours <= 24 && 24 % intervalHours === 0) {
    const d = new Date(ms);
    d.setMinutes(0, 0, 0);
    d.setHours(Math.floor(d.getHours() / intervalHours) * intervalHours);
    return d.getTime();
  }
  return Math.floor(ms / intervalMs) * intervalMs;
};

const formatAxisTime = (ms, spanMs) => {
  const d = new Date(ms);
  const hours = String(d.getHours()).padStart(2, '0');
  const mins = String(d.getMinutes()).padStart(2, '0');
  if (spanMs > 24 * 60 * 60 * 1000) {
    const month = d.toLocaleString('en-US', { month: 'short' });
    const day = d.getDate();
    return `${month} ${day} ${hours}:${mins}`;
  }
  return `${hours}:${mins}`;
};

const formatWindowLabel = (startMs, intervalHours) => {
  const start = new Date(startMs);
  const end = new Date(startMs + intervalHours * HOUR_MS);
  const datePart = start.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const startTime = `${String(start.getHours()).padStart(2, '0')}:00`;
  const endTime = `${String(end.getHours()).padStart(2, '0')}:00`;
  return `${datePart} · ${startTime} – ${endTime}`;
};

const findClosestPoint = (points, targetTime) => {
  if (!points.length) return null;
  let low = 0;
  let high = points.length - 1;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (points[mid].time < targetTime) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }
  if (low === 0) return points[0];
  const prev = points[low - 1];
  const curr = points[low];
  return Math.abs(targetTime - prev.time) <= Math.abs(curr.time - targetTime) ? prev : curr;
};

const PlayerCountChart = ({
  data = playerCountsData,
  intervalHours = DEFAULT_INTERVAL_HOURS,
}) => {
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const svgRef = useRef(null);

  const safeIntervalHours = Math.max(1, Number(intervalHours) || DEFAULT_INTERVAL_HOURS);
  const intervalMs = safeIntervalHours * HOUR_MS;

  const bucketedData = useMemo(() => {
    if (!Array.isArray(data)) return [];

    const parsed = data
      .map((entry) => ({
        time: parseTimestamp(entry.timestamp),
        players: Number(entry.players) || 0,
        maxPlayers: Number(entry.maxPlayers) || 100,
      }))
      .filter((entry) => !Number.isNaN(entry.time))
      .sort((a, b) => a.time - b.time);

    if (!parsed.length) return [];

    const latestTime = parsed[parsed.length - 1].time;
    const cutoff = latestTime - SEVEN_DAYS_MS;
    const recent = parsed.filter((entry) => entry.time >= cutoff);

    const buckets = new Map();
    for (const entry of recent) {
      const bucketStart = getBucketStart(entry.time, safeIntervalHours);
      const existing = buckets.get(bucketStart);
      if (existing) {
        existing.sum += entry.players;
        existing.count += 1;
        if (entry.maxPlayers > existing.maxPlayers) {
          existing.maxPlayers = entry.maxPlayers;
        }
      } else {
        buckets.set(bucketStart, {
          time: bucketStart,
          sum: entry.players,
          count: 1,
          maxPlayers: entry.maxPlayers,
        });
      }
    }

    return Array.from(buckets.values())
      .sort((a, b) => a.time - b.time)
      .map((bucket) => ({
        time: bucket.time,
        players: Number((bucket.sum / bucket.count).toFixed(1)),
        maxPlayers: bucket.maxPlayers,
        samples: bucket.count,
      }));
  }, [data, safeIntervalHours]);

  const peakAverage = useMemo(() => {
    if (!bucketedData.length) return 0;
    let peak = 0;
    for (const pt of bucketedData) {
      if (pt.players > peak) {
        peak = pt.players;
      }
    }
    return peak;
  }, [bucketedData]);

  const chartGeometry = useMemo(() => {
    if (!bucketedData.length) return null;

    const minTime = bucketedData[0].time;
    const maxTime = bucketedData[bucketedData.length - 1].time;
    const timeSpan = Math.max(maxTime - minTime, intervalMs);

    const yMax = Math.max(10, Math.ceil((peakAverage + 2) / 5) * 5);
    const yTickCount = 5;
    const yTicks = Array.from({ length: yTickCount + 1 }, (_, i) =>
      Math.round((yMax / yTickCount) * i)
    );

    const xTickCount = Math.min(6, Math.max(2, bucketedData.length - 1));
    const xTicks = Array.from({ length: xTickCount + 1 }, (_, i) => {
      const t = minTime + (timeSpan * i) / xTickCount;
      return {
        time: t,
        x: PADDING.left + (PLOT_WIDTH * i) / xTickCount,
        label: formatAxisTime(t, timeSpan),
      };
    });

    const getX = (time) =>
      bucketedData.length === 1
        ? PADDING.left + PLOT_WIDTH / 2
        : PADDING.left + ((time - minTime) / timeSpan) * PLOT_WIDTH;
    const getY = (players) => PADDING.top + PLOT_HEIGHT - (players / yMax) * PLOT_HEIGHT;

    const coords = bucketedData.map((pt) => ({
      ...pt,
      x: getX(pt.time),
      y: getY(pt.players),
    }));

    const linePath = coords
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
      .join(' ');

    const baselineY = (PADDING.top + PLOT_HEIGHT).toFixed(1);
    const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${baselineY} L${coords[0].x.toFixed(1)},${baselineY} Z`;

    return {
      minTime,
      maxTime,
      timeSpan,
      yMax,
      yTicks,
      xTicks,
      coords,
      linePath,
      areaPath,
      getX,
      getY,
    };
  }, [bucketedData, peakAverage, intervalMs]);

  const updateHoverFromClientX = useCallback(
    (clientX) => {
      if (!svgRef.current || !chartGeometry) return;
      const rect = svgRef.current.getBoundingClientRect();
      if (!rect.width) return;

      const svgX = ((clientX - rect.left) / rect.width) * CHART_WIDTH;
      const clampedX = Math.max(PADDING.left, Math.min(PADDING.left + PLOT_WIDTH, svgX));
      const ratio = (clampedX - PADDING.left) / PLOT_WIDTH;
      const targetTime = chartGeometry.minTime + ratio * chartGeometry.timeSpan;
      const closest = findClosestPoint(chartGeometry.coords, targetTime);
      setHoveredPoint(closest);
    },
    [chartGeometry]
  );

  const handleMouseMove = (e) => {
    updateHoverFromClientX(e.clientX);
  };

  const handleTouchMove = (e) => {
    if (e.touches && e.touches.length > 0) {
      updateHoverFromClientX(e.touches[0].clientX);
    }
  };

  const handleMouseLeave = () => {
    setHoveredPoint(null);
  };

  if (!bucketedData.length || !chartGeometry) {
    return null;
  }

  const tooltipLeftPercent = hoveredPoint
    ? (hoveredPoint.x / CHART_WIDTH) * 100
    : 0;
  const tooltipAlignRight = tooltipLeftPercent > 72;
  const tooltipAlignLeft = tooltipLeftPercent < 28;

  return (
    <section
      aria-label="Player Count History"
      className="relative py-10 overflow-hidden bg-gradient-to-r from-green-400 to-green-500"
    >
      <div className="max-w-6xl mx-auto px-4">
        {/* Chart Card */}
        <div className="bg-white dark:bg-[#131316] rounded-xl shadow-lg p-4 sm:p-6 transition-colors duration-200">
          <h2 className="text-3xl font-bold text-gray-800 dark:text-[#fafafa] mb-4">
            Player Count History
          </h2>

          <div className="relative w-full select-none">
            {/* Floating Tooltip */}
            {hoveredPoint && (
              <div
                role="status"
                className="pointer-events-none absolute top-2 z-10 rounded-lg bg-gray-900/95 dark:bg-[#1a1a20]/95 border border-gray-700 dark:border-[#27272a] px-3 py-2 text-xs text-white shadow-lg backdrop-blur-xs"
                style={{
                  left: `${tooltipLeftPercent}%`,
                  transform: tooltipAlignRight
                    ? 'translateX(-100%)'
                    : tooltipAlignLeft
                    ? 'translateX(0%)'
                    : 'translateX(-50%)',
                }}
              >
                <div className="font-semibold text-green-400">
                  Average Player Count: {hoveredPoint.players.toFixed(1)}
                </div>
                <div className="text-gray-300 dark:text-[#a1a1aa] whitespace-nowrap">
                  {formatWindowLabel(hoveredPoint.time, safeIntervalHours)}
                </div>
              </div>
            )}

            <svg
              ref={svgRef}
              viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
              className="w-full h-auto overflow-visible"
              role="img"
              aria-label={`${safeIntervalHours}-hour average player count graph over the last 7 days, peaking at ${peakAverage.toFixed(1)} average players`}
            >
              <defs>
                <linearGradient id="playerCountLineGradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#4ade80" />
                  <stop offset="100%" stopColor="#22c55e" />
                </linearGradient>
                <linearGradient id="playerCountAreaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4ade80" stopOpacity="0.35" />
                  <stop offset="50%" stopColor="#22c55e" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#22c55e" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Horizontal Gridlines & Y-axis labels */}
              {chartGeometry.yTicks.map((tick) => {
                const y = chartGeometry.getY(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={PADDING.left}
                      y1={y}
                      x2={PADDING.left + PLOT_WIDTH}
                      y2={y}
                      className="stroke-gray-200 dark:stroke-[#27272a]"
                      strokeDasharray={tick === 0 ? undefined : '4 4'}
                      strokeWidth="1"
                    />
                    <text
                      x={PADDING.left - 10}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-gray-500 dark:fill-[#a1a1aa] text-[11px]"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* X-axis labels */}
              {chartGeometry.xTicks.map((tick, idx) => (
                <g key={idx}>
                  <line
                    x1={tick.x}
                    y1={PADDING.top + PLOT_HEIGHT}
                    x2={tick.x}
                    y2={PADDING.top + PLOT_HEIGHT + 5}
                    className="stroke-gray-300 dark:stroke-[#27272a]"
                    strokeWidth="1"
                  />
                  <text
                    x={tick.x}
                    y={PADDING.top + PLOT_HEIGHT + 22}
                    textAnchor={
                      idx === 0
                        ? 'start'
                        : idx === chartGeometry.xTicks.length - 1
                        ? 'end'
                        : 'middle'
                    }
                    className="fill-gray-500 dark:fill-[#a1a1aa] text-[11px]"
                  >
                    {tick.label}
                  </text>
                </g>
              ))}

              {/* Area Fill */}
              <path d={chartGeometry.areaPath} fill="url(#playerCountAreaGradient)" />

              {/* Line Stroke */}
              <path
                d={chartGeometry.linePath}
                fill="none"
                stroke="url(#playerCountLineGradient)"
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />

              {/* Data Points for each 2-hour interval */}
              {chartGeometry.coords.map((pt) => (
                <circle
                  key={pt.time}
                  cx={pt.x}
                  cy={pt.y}
                  r="2.5"
                  fill="url(#playerCountLineGradient)"
                />
              ))}

              {/* Hover Crosshair & Active Point */}
              {hoveredPoint && (
                <g>
                  <line
                    x1={hoveredPoint.x}
                    y1={PADDING.top}
                    x2={hoveredPoint.x}
                    y2={PADDING.top + PLOT_HEIGHT}
                    className="stroke-green-500/70"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />
                  <circle
                    cx={hoveredPoint.x}
                    cy={hoveredPoint.y}
                    r="6"
                    className="fill-green-500/25"
                  />
                  <circle
                    cx={hoveredPoint.x}
                    cy={hoveredPoint.y}
                    r="3.5"
                    className="fill-green-500 stroke-white dark:stroke-[#131316]"
                    strokeWidth="2"
                  />
                </g>
              )}

              {/* Interactive Overlay */}
              <rect
                x={PADDING.left}
                y={PADDING.top}
                width={PLOT_WIDTH}
                height={PLOT_HEIGHT}
                fill="transparent"
                className="cursor-crosshair"
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                onTouchStart={handleTouchMove}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleMouseLeave}
              />
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PlayerCountChart;
