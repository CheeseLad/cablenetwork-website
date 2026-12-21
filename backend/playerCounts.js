const fs = require('fs/promises');
const path = require('path');

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const DEFAULT_INTERVAL_HOURS = 4;
const DEFAULT_WINDOW_DAYS = 7;
const DEFAULT_DATA_PATH = path.join(__dirname, 'data', 'playerCounts.json');

const HAS_TIMEZONE_RE = /(?:[zZ]|[+-]\d{2}:?\d{2})$/;

function sanitizeIntervalHours(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return DEFAULT_INTERVAL_HOURS;
  }
  return Math.min(24, Math.floor(parsed));
}

function parseUtcTimestamp(ts) {
  if (!ts) return NaN;
  const trimmed = String(ts).trim();
  if (!trimmed) return NaN;
  const normalized = trimmed.includes('T') ? trimmed : trimmed.replace(' ', 'T');
  const utcString = HAS_TIMEZONE_RE.test(normalized) ? normalized : `${normalized}Z`;
  return Date.parse(utcString);
}

function getUtcBucketStart(ms, intervalHours) {
  const intervalMs = intervalHours * HOUR_MS;
  if (intervalHours <= 24 && 24 % intervalHours === 0) {
    const d = new Date(ms);
    d.setUTCMinutes(0, 0, 0);
    d.setUTCHours(Math.floor(d.getUTCHours() / intervalHours) * intervalHours);
    return d.getTime();
  }
  return Math.floor(ms / intervalMs) * intervalMs;
}

function calculatePlayerCountSeries(
  rawData,
  { intervalHours = DEFAULT_INTERVAL_HOURS, windowDays = DEFAULT_WINDOW_DAYS } = {}
) {
  const safeIntervalHours = sanitizeIntervalHours(intervalHours);

  if (!Array.isArray(rawData) || rawData.length === 0) {
    return {
      intervalHours: safeIntervalHours,
      peakAverage: 0,
      latestTimestamp: null,
      points: []
    };
  }

  const parsed = rawData
    .map((entry) => ({
      time: parseUtcTimestamp(entry?.timestamp),
      players: Number(entry?.players) || 0,
      maxPlayers: Number(entry?.maxPlayers) || 100
    }))
    .filter((entry) => !Number.isNaN(entry.time))
    .sort((a, b) => a.time - b.time);

  if (parsed.length === 0) {
    return {
      intervalHours: safeIntervalHours,
      peakAverage: 0,
      latestTimestamp: null,
      points: []
    };
  }

  const latestTime = parsed[parsed.length - 1].time;
  const cutoff = latestTime - windowDays * DAY_MS;
  const recent = parsed.filter((entry) => entry.time >= cutoff);

  const buckets = new Map();
  for (const entry of recent) {
    const bucketStart = getUtcBucketStart(entry.time, safeIntervalHours);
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
        maxPlayers: entry.maxPlayers
      });
    }
  }

  let peakAverage = 0;
  const points = Array.from(buckets.values())
    .sort((a, b) => a.time - b.time)
    .map((bucket) => {
      const players = Number((bucket.sum / bucket.count).toFixed(1));
      if (players > peakAverage) {
        peakAverage = players;
      }
      return {
        time: bucket.time,
        players,
        maxPlayers: bucket.maxPlayers,
        samples: bucket.count
      };
    });

  return {
    intervalHours: safeIntervalHours,
    peakAverage,
    latestTimestamp: latestTime,
    points
  };
}

async function loadPlayerCountSeries({
  filePath = DEFAULT_DATA_PATH,
  intervalHours = DEFAULT_INTERVAL_HOURS,
  windowDays = DEFAULT_WINDOW_DAYS
} = {}) {
  const rawContent = await fs.readFile(filePath, 'utf8');
  const rawData = JSON.parse(rawContent);
  return calculatePlayerCountSeries(rawData, { intervalHours, windowDays });
}

module.exports = {
  DEFAULT_INTERVAL_HOURS,
  DEFAULT_WINDOW_DAYS,
  DEFAULT_DATA_PATH,
  sanitizeIntervalHours,
  parseUtcTimestamp,
  getUtcBucketStart,
  calculatePlayerCountSeries,
  loadPlayerCountSeries
};
