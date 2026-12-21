require('dotenv').config();

const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const helmet = require('helmet');
const axios = require('axios');
const { Filter } = require('bad-words');
const { InMemoryCache } = require('./cache');
const { logger, createRequestLogger } = require('./logger');
const {
  buildDocsSearchIndex,
  searchSectionEntries,
  searchDocEntries,
  searchEconomyItems
} = require('./searchIndex');
const {
  loadPlayerCountSeries,
  sanitizeIntervalHours
} = require('./playerCounts');
const { createAuthRouter } = require('./auth');
const { createStaffDocsRouter } = require('./staffDocs');

const app = express();
app.set('trust proxy', 1);
const profanityFilter = new Filter();

function filterProfanity(name) {
  if (!name) return name;
  try {
    return profanityFilter.clean(String(name));
  } catch {
    return name;
  }
}
const CACHE_TTL_MS = 30 * 1000;
const SEARCH_INDEX_TTL_MS = 15 * 60 * 1000;
const PLAYER_COUNTS_TTL_MS = 5 * 60 * 1000;
const HTTP_TIMEOUT_MS = 10000;
const apiCache = new InMemoryCache({
  ttlMs: CACHE_TTL_MS,
  maxEntries: 500,
  cleanupIntervalMs: CACHE_TTL_MS,
  logger: logger.child({ component: 'cache' })
});

const port = 5000;
const apiKey = process.env.STEAM_API_KEY?.trim();
const collectionId = process.env.STEAM_WORKSHOP_COLLECTION_ID?.trim();
const UapiKey = process.env.UNTURNED_API_KEY?.trim();
const serverID = process.env.UNTURNED_SERVER_ID != null
  ? String(process.env.UNTURNED_SERVER_ID).trim()
  : '';


const auth = createAuthRouter({
  steamApiKey: apiKey,
  logger: logger.child({ component: 'auth' })
});

const staffDocs = createStaffDocsRouter({
  requireStaffDocsAccess: auth.requireStaffDocsAccess,
  apiCache,
  logger: logger.child({ component: 'staffDocs' }),
  timeoutMs: HTTP_TIMEOUT_MS
});

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'same-site' }
  })
);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }
      const normalized = origin.replace(/\/+$/, '');
      if (auth.allowedOrigins.has(normalized)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true
  })
);
app.use(createRequestLogger(logger));
app.use(auth.router);
app.use(staffDocs.router);

const DB_QUERY_TIMEOUT_MS = 10000;
const MYSQL_POOL_DEFAULTS = {
  waitForConnections: true,
  connectionLimit: 100,
  maxIdle: 10,
  idleTimeout: 60000,
  queueLimit: 0,
  connectTimeout: 10000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000
};

const TRANSIENT_DB_ERROR_CODES = new Set([
  'PROTOCOL_CONNECTION_LOST',
  'PROTOCOL_SEQUENCE_TIMEOUT',
  'PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR',
  'ECONNRESET',
  'ETIMEDOUT',
  'EPIPE'
]);

const getItemShopDbConfig = () => {
  if (process.env.DATABASE_URL) {
    const parsedUrl = new URL(process.env.DATABASE_URL);
    return {
      ...MYSQL_POOL_DEFAULTS,
      host: parsedUrl.hostname,
      port: parsedUrl.port ? Number(parsedUrl.port) : 3306,
      user: decodeURIComponent(parsedUrl.username),
      password: decodeURIComponent(parsedUrl.password),
      database: parsedUrl.pathname.replace(/^\//, '')
    };
  }

  return {
    ...MYSQL_POOL_DEFAULTS,
    host: process.env.DATABASE_HOST,
    port: process.env.DATABASE_PORT ? Number(process.env.DATABASE_PORT) : 3306,
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_NAME
  };
};

const itemShopDb = mysql.createPool(getItemShopDbConfig());

itemShopDb.query('SELECT 1', (err) => {
  if (err) {
    logger.error('Item Shop MySQL connection test failed', { db: 'itemShop', err });
  } else {
    logger.info('Connected to Item Shop MySQL database via connection pool', { db: 'itemShop' });
  }
});

itemShopDb.on('error', (err) => {
  logger.error('Item Shop MySQL pool error', { db: 'itemShop', err });
});

const executePoolQuery = (pool, sql, params = [], timeout = DB_QUERY_TIMEOUT_MS) =>
  new Promise((resolve, reject) => {
    pool.query({ sql, values: params, timeout }, (err, results) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(results);
    });
  });

const queryPool = async (pool, sql, params = [], { retries = 1, timeout = DB_QUERY_TIMEOUT_MS } = {}) => {
  try {
    return await executePoolQuery(pool, sql, params, timeout);
  } catch (err) {
    if (retries > 0 && TRANSIENT_DB_ERROR_CODES.has(err?.code)) {
      logger.warn('Transient MySQL error, retrying query once', {
        code: err.code,
        message: err.message
      });
      return executePoolQuery(pool, sql, params, timeout);
    }
    throw err;
  }
};

app.get('/', (req, res) => {
  res.send('Cable Network Website API');
});

app.get('/api/leaderboard', async (req, res) => {
  const query = `
    SELECT e.SteamID, e.Balance, p.SteamName, p.AvatarIcon
    FROM CCRP_Economy e
    LEFT JOIN Crypto_PlayersData p ON e.SteamID = p.SteamID
    ORDER BY e.Balance DESC
    LIMIT 12;
  `;

  try {
    const results = await apiCache.getOrSet(
      'leaderboard',
      async () => {
        const rows = await queryPool(itemShopDb, query);
        return rows.map((player) => ({
          ...player,
          SteamName: filterProfanity(player.SteamName),
        }));
      },
      { fallbackToStale: true }
    );
    res.json(results);
  } catch (err) {
    logger.error('Error fetching leaderboard data', { requestId: req.requestId, err });
    res.status(500).json({ error: 'Database error' });
  }
});

app.get('/api/active-users', async (req, res) => {
  const query = `
    SELECT COUNT(*) AS activeUsersCount
    FROM CCRP_Economy;
  `;

  try {
    const data = await apiCache.getOrSet(
      'active-users',
      async () => {
        const results = await queryPool(itemShopDb, query);
        return { activeUsersCount: results[0].activeUsersCount };
      },
      { fallbackToStale: true }
    );
    res.json(data);
  } catch (err) {
    logger.error('Error fetching active users count', { requestId: req.requestId, err });
    res.status(500).json({ error: 'Database error' });
  }
});

app.get('/api/total-playtime', async (req, res) => {
  const query = `
    SELECT COALESCE(SUM(PlaytimeSeconds), 0) AS totalPlayTime
    FROM CCRP_PlayerData;
  `;

  try {
    const data = await apiCache.getOrSet(
      'total-playtime',
      async () => {
        const results = await queryPool(itemShopDb, query);
        return { totalPlayTime: Number(results[0]?.totalPlayTime) || 0 };
      },
      { fallbackToStale: true }
    );

    res.json(data);
  } catch (err) {
    logger.error('Error fetching total playtime', { requestId: req.requestId, err });
    res.status(500).json({ error: 'Database error' });
  }
});

app.get('/api/player-counts', async (req, res) => {
  const safeIntervalHours = sanitizeIntervalHours(req.query.intervalHours);

  try {
    const data = await apiCache.getOrSet(
      `player-counts:${safeIntervalHours}`,
      () => loadPlayerCountSeries({ intervalHours: safeIntervalHours }),
      { ttlMs: PLAYER_COUNTS_TTL_MS, fallbackToStale: true }
    );
    res.json(data);
  } catch (err) {
    logger.error('Error loading player counts data', { requestId: req.requestId, err });
    res.status(500).json({ error: 'Failed to load player counts data' });
  }
});

const ALLOWED_ITEM_SORT_COLUMNS = ['Id', 'ItemName', 'Selling', 'Buying'];
const NUMERIC_ITEM_SORT_COLUMNS = new Set(['Id', 'Selling', 'Buying']);

const ITEMS_QUERY = `
  SELECT Id, ItemName, Selling, Buying
  FROM CCRP_ItemShop
`;

const getItemsCached = () =>
  apiCache.getOrSet(
    'items',
    () => queryPool(itemShopDb, ITEMS_QUERY),
    { fallbackToStale: true }
  );

const getDocsSearchIndexCached = () =>
  apiCache.getOrSet(
    'search-docs-index',
    () => buildDocsSearchIndex({ timeoutMs: HTTP_TIMEOUT_MS, logger }),
    { ttlMs: SEARCH_INDEX_TTL_MS, fallbackToStale: true }
  );

app.get('/api/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 6));
  const session = auth.getSessionFromRequest(req);
  const canSearchStaffDocs = Boolean(session?.canAccessStaffDocs);

  if (canSearchStaffDocs) {
    res.setHeader('Cache-Control', 'private, no-store');
  }

  if (q.length < 2) {
    res.json({
      query: q,
      results: { docs: [], modIds: [], economy: [], staffDocs: [] }
    });
    return;
  }

  try {
    const tasks = [
      getDocsSearchIndexCached(),
      getItemsCached()
    ];
    if (canSearchStaffDocs) {
      tasks.push(staffDocs.getStaffDocsSearchIndex());
    }

    const [docsResult, itemsResult, staffDocsResult] = await Promise.allSettled(tasks);

    const docEntries = docsResult.status === 'fulfilled' ? docsResult.value : [];
    const items = itemsResult.status === 'fulfilled' ? itemsResult.value : [];
    const staffEntries =
      canSearchStaffDocs && staffDocsResult?.status === 'fulfilled'
        ? staffDocsResult.value
        : [];

    if (docsResult.status === 'rejected') {
      logger.warn('Docs search index unavailable during search', {
        requestId: req.requestId,
        err: docsResult.reason
      });
    }
    if (itemsResult.status === 'rejected') {
      logger.warn('Items unavailable during search', {
        requestId: req.requestId,
        err: itemsResult.reason
      });
    }
    if (canSearchStaffDocs && staffDocsResult?.status === 'rejected') {
      logger.warn('Staff docs search index unavailable during search', {
        requestId: req.requestId,
        err: staffDocsResult.reason
      });
    }

    const { docs, modIds } = searchDocEntries(docEntries, q, { limitPerCategory: limit });
    const economy = searchEconomyItems(items, q, { limit });
    const staffDocMatches = canSearchStaffDocs
      ? searchSectionEntries(staffEntries, q, { limit })
      : [];

    res.json({
      query: q,
      results: { docs, modIds, economy, staffDocs: staffDocMatches }
    });
  } catch (err) {
    logger.error('Error executing global search', { requestId: req.requestId, err });
    res.status(500).json({ error: 'Search failed' });
  }
});

app.get('/api/items', async (req, res) => {
  const { sortBy = 'Id', sortOrder = 'asc', search = '' } = req.query;
  const safeSortBy = ALLOWED_ITEM_SORT_COLUMNS.includes(sortBy) ? sortBy : 'Id';
  const safeSortOrder = String(sortOrder).toLowerCase() === 'desc' ? 'DESC' : 'ASC';
  const normalizedSearch = String(search).toLowerCase();

  try {
    const allItems = await getItemsCached();

    const filtered = normalizedSearch
      ? allItems.filter((item) => String(item.ItemName ?? '').toLowerCase().includes(normalizedSearch))
      : [...allItems];

    const direction = safeSortOrder === 'DESC' ? -1 : 1;
    const isNumericColumn = NUMERIC_ITEM_SORT_COLUMNS.has(safeSortBy);

    filtered.sort((a, b) => {
      const aVal = a[safeSortBy];
      const bVal = b[safeSortBy];
      if (aVal === bVal) return 0;
      if (aVal == null) return 1;
      if (bVal == null) return -1;

      if (isNumericColumn) {
        const aNum = Number(aVal);
        const bNum = Number(bVal);
        if (!Number.isNaN(aNum) && !Number.isNaN(bNum)) {
          return (aNum - bNum) * direction;
        }
      }

      return String(aVal).localeCompare(String(bVal), undefined, { sensitivity: 'base', numeric: true }) * direction;
    });

    res.json(filtered);
  } catch (err) {
    logger.error('Error fetching item shop data', { requestId: req.requestId, err });
    res.status(500).json({ error: 'Database error' });
  }
});

app.get('/api/workshop-mods', async (req, res) => {
  try {
    const mods = await apiCache.getOrSet(
      'workshop-mods',
      async () => {
        const collectionUrl = 'https://api.steampowered.com/IPublishedFileService/GetDetails/v1/';
        const collectionResponse = await axios.get(collectionUrl, {
          timeout: HTTP_TIMEOUT_MS,
          params: {
            key: apiKey,
            includevotes: true,
            includechildren: true,
            'publishedfileids[0]': collectionId
          }
        });

        const children = collectionResponse.data?.response?.publishedfiledetails?.[0]?.children ?? [];
        const modIds = children.map((child) => child.publishedfileid).filter(Boolean);
        if (modIds.length === 0) {
          return [];
        }

        const modParams = {
          key: apiKey,
          includevotes: true,
          includechildren: false
        };
        modIds.forEach((modId, index) => {
          modParams[`publishedfileids[${index}]`] = modId;
        });

        const modDetailsResponse = await axios.get(collectionUrl, {
          timeout: HTTP_TIMEOUT_MS,
          params: modParams
        });

        return modDetailsResponse.data?.response?.publishedfiledetails ?? [];
      },
      { fallbackToStale: true }
    );

    res.json(mods);
  } catch (error) {
    logger.error('Error fetching workshop mods', { requestId: req.requestId, err: error });
    res.status(500).json({ error: 'Failed to fetch workshop mods' });
  }
});

app.get('/api/server', async (req, res) => {
  try {
    const serverData = await apiCache.getOrSet(
      'server',
      async () => {
        const response = await axios.get('https://unturned-servers.net/api/', {
          timeout: HTTP_TIMEOUT_MS,
          params: {
            object: 'servers',
            element: 'detail',
            key: UapiKey
          }
        });
        const data = response.data;

        if (data && data.id != null && String(data.id).trim() === serverID) {
          return {
            id: data.id,
            address: data.address,
            port: data.port,
            hostname: data.hostname,
            players: data.players,
            maxplayers: data.maxplayers,
            score: data.score,
            rank: data.rank,
            map: data.map,
            is_online: data.is_online,
            uptime: data.uptime,
            votes: data.votes,
            version: data.version,
            location: data.location,
            favorited: data.favorited,
            last_check: data.last_check,
            last_online: data.last_online,
            url: data.url
          };
        }

        const notFoundError = new Error('Server data not found.');
        notFoundError.statusCode = 404;
        notFoundError.returnedId = data?.id ?? null;
        if (typeof data === 'string') {
          notFoundError.upstreamMessage = data.trim().slice(0, 200);
        }
        throw notFoundError;
      },
      { fallbackToStale: true }
    );

    res.json(serverData);
  } catch (error) {
    if (error.statusCode === 404) {
      logger.warn('Unturned server data not found', {
        requestId: req.requestId,
        serverID,
        returnedId: error.returnedId,
        ...(error.upstreamMessage ? { upstreamMessage: error.upstreamMessage } : {})
      });
      res.status(404).json({ error: 'Server data not found.' });
      return;
    }
    logger.error('Error fetching server data', { requestId: req.requestId, err: error });
    res.status(500).json({ error: 'Failed to fetch server data.' });
  }
});

app.use((err, req, res, next) => {
  logger.error('Unhandled Express error', {
    requestId: req.requestId,
    method: req.method,
    path: req.originalUrl || req.url,
    err
  });
  if (res.headersSent) {
    next(err);
    return;
  }
  res.status(500).json({ error: 'Internal server error' });
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', { err: reason });
});

process.on('uncaughtException', (err) => {
  logger.error('Uncaught exception', { err });
  process.exit(1);
});

const server = app.listen(port, () => {
  logger.info('Server started', {
    port,
    cacheTtlMs: CACHE_TTL_MS,
    logLevel: logger.level,
    logFormat: logger.format
  });

  // Pre-warm the GitHub docs search index in the background
  getDocsSearchIndexCached()
    .then((entries) => {
      logger.info('Docs search index warmed', { sections: entries.length });
    })
    .catch((err) => {
      logger.warn('Initial docs search index warm failed', { err });
    });
});

let isShuttingDown = false;
const shutdown = (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  logger.info('Shutting down server', { signal });

  apiCache.destroy();
  server.close(() => {
    itemShopDb.end((err) => {
      if (err) {
        logger.error('Error closing MySQL pool', { err });
        process.exit(1);
      }
      process.exit(0);
    });
  });

  setTimeout(() => {
    logger.warn('Forced shutdown after timeout');
    process.exit(1);
  }, 10000).unref();
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
