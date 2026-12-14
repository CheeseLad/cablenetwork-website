import { API_URL } from '../config/api';

const CACHE_TTL_MS = 5 * 60 * 1000;

let cachedMods = null;
let cacheTimestamp = 0;
let inFlightPromise = null;

/**
 * Fetches workshop mods with in-flight request deduplication and short-lived in-memory caching.
 * Prevents duplicate /api/workshop-mods calls across ServerBanner, StatsPage, and SteamWorkshopGrid.
 *
 * @param {boolean} [forceRefresh=false]
 * @returns {Promise<Array>}
 */
export async function fetchWorkshopMods(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cachedMods !== null && now - cacheTimestamp < CACHE_TTL_MS) {
    return cachedMods;
  }

  if (!forceRefresh && inFlightPromise) {
    return inFlightPromise;
  }

  inFlightPromise = fetch(`${API_URL}/api/workshop-mods`)
    .then(async (response) => {
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      const mods = Array.isArray(data) ? data : [];
      cachedMods = mods;
      cacheTimestamp = Date.now();
      return mods;
    })
    .finally(() => {
      inFlightPromise = null;
    });

  return inFlightPromise;
}

export function clearWorkshopModsCache() {
  cachedMods = null;
  cacheTimestamp = 0;
  inFlightPromise = null;
}
