require('dotenv').config();

const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const axios = require('axios');
const { InMemoryCache } = require('./cache');
const { logger, createRequestLogger } = require('./logger');

const app = express();
const CACHE_TTL_MS = 30 * 1000;
const apiCache = new InMemoryCache({
  ttlMs: CACHE_TTL_MS,
  maxEntries: 500,
  cleanupIntervalMs: CACHE_TTL_MS,
  logger: logger.child({ component: 'cache' })
});

const port = 5000;
const apiKey = process.env.STEAM_API_KEY;
const collectionId = process.env.STEAM_WORKSHOP_COLLECTION_ID;
const UapiKey = process.env.UNTURNED_API_KEY;
const serverID = process.env.SERVER_ID;
const pterodactylPanelUrl = (process.env.PTERODACTYL_PANEL_URL || 'https://control.modernhosting.com').replace(/\/+$/, '');
const pterodactylServerId = process.env.PTERODACTYL_SERVER_ID || '0110abf0';
const pterodactylApiKey = process.env.PTERODACTYL_API_KEY;
const playtimeFilePath = process.env.PLAYTIME_FILE_PATH || '/Servers/unturned/Rocket/Plugins/CCRP Plugin/Data/Playtime.json';


app.use(cors());
app.use(express.json());
app.use(createRequestLogger(logger));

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

const db = mysql.createPool({
  ...MYSQL_POOL_DEFAULTS,
  host: process.env.UNTURNED_SERVER_DATABASE_HOST,
  user: process.env.UNTURNED_SERVER_DATABASE_USER,
  password: process.env.UNTURNED_SERVER_DATABASE_PASSWORD,
  database: process.env.UNTURNED_SERVER_DATABASE_NAME
});

const getItemShopDbConfig = () => {
  if (process.env.ITEM_SHOP_DATABASE_URL) {
    const parsedUrl = new URL(process.env.ITEM_SHOP_DATABASE_URL);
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
    host: process.env.ITEM_SHOP_DATABASE_HOST,
    port: process.env.ITEM_SHOP_DATABASE_PORT ? Number(process.env.ITEM_SHOP_DATABASE_PORT) : 3306,
    user: process.env.ITEM_SHOP_DATABASE_USER,
    password: process.env.ITEM_SHOP_DATABASE_PASSWORD,
    database: process.env.ITEM_SHOP_DATABASE_NAME
  };
};

const itemShopDb = mysql.createPool(getItemShopDbConfig());

db.query('SELECT 1', (err) => {
  if (err) {
    logger.error('MySQL connection test failed', { db: 'unturned', err });
  } else {
    logger.info('Connected to MySQL database via connection pool', { db: 'unturned' });
  }
});

db.on('error', (err) => {
  logger.error('MySQL pool error', { db: 'unturned', err });
});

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
      () => queryPool(itemShopDb, query),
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
  if (!pterodactylApiKey) {
    logger.error('PTERODACTYL_API_KEY is not configured', { requestId: req.requestId });
    res.status(500).json({ error: 'Playtime API key is not configured' });
    return;
  }

  try {
    const data = await apiCache.getOrSet(
      'total-playtime',
      async () => {
        try {
          const response = await axios.get(
            `${pterodactylPanelUrl}/api/client/servers/${pterodactylServerId}/files/contents`,
            {
              params: { file: playtimeFilePath },
              headers: {
                Authorization: `Bearer ${pterodactylApiKey}`,
                Accept: 'application/json, text/plain, */*'
              }
            }
          );

          const players = typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
          if (!Array.isArray(players)) {
            throw new Error('Unexpected Playtime.json format');
          }

          const totalPlayTime = players.reduce((sum, player) => sum + (Number(player?.PlayTime) || 0), 0);
          return { totalPlayTime };
        } catch (err) {
          logger.error('Error fetching total playtime from Playtime.json', { requestId: req.requestId, err });
          throw err;
        }
      },
      { fallbackToStale: true }
    );

    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch total playtime' });
  }
});

const ALLOWED_ITEM_SORT_COLUMNS = ['Id', 'ItemName', 'Selling', 'Buying'];
const NUMERIC_ITEM_SORT_COLUMNS = new Set(['Id', 'Selling', 'Buying']);

app.get('/api/items', async (req, res) => {
  const { sortBy = 'Id', sortOrder = 'asc', search = '' } = req.query;
  const safeSortBy = ALLOWED_ITEM_SORT_COLUMNS.includes(sortBy) ? sortBy : 'Id';
  const safeSortOrder = String(sortOrder).toLowerCase() === 'desc' ? 'DESC' : 'ASC';
  const normalizedSearch = String(search).toLowerCase();

  const query = `
    SELECT Id, ItemName, Selling, Buying
    FROM CCRP_ItemShop
  `;

  try {
    const allItems = await apiCache.getOrSet(
      'items',
      () => queryPool(itemShopDb, query),
      { fallbackToStale: true }
    );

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
    const mods = await apiCache.getOrSet('workshop-mods', async () => {
      const collectionUrl = 'https://api.steampowered.com/IPublishedFileService/GetDetails/v1/';
      const collectionResponse = await axios.get(collectionUrl, {
        params: {
          key: apiKey,
          includevotes: true,
          includechildren: true,
          "publishedfileids[0]": collectionId
        }
      });

      const modIds = collectionResponse.data.response.publishedfiledetails[0].children.map(child => child.publishedfileid);

      const modDetailsPromises = modIds.map(modId =>
        axios.get(collectionUrl, {
          params: {
            key: apiKey,
            includevotes: true,
            includechildren: false,
            "publishedfileids[0]": modId
          }
        })
      );

      const modDetailsResponses = await Promise.all(modDetailsPromises);

      return modDetailsResponses.flatMap(response => response.data.response.publishedfiledetails);
    });

    res.json(mods);
  } catch (error) {
    logger.error('Error fetching workshop mods', { requestId: req.requestId, err: error });
    res.status(500).json({ error: 'Failed to fetch workshop mods' });
  }
});

app.get('/api/server', async (req, res) => {
  try {
    const serverData = await apiCache.getOrSet('server', async () => {
      const response = await axios.get(`https://unturned-servers.net/api/?object=servers&element=detail&key=${UapiKey}`);
      const data = response.data;

      if (data && data.id === serverID) {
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
      throw notFoundError;
    });

    res.json(serverData);
  } catch (error) {
    if (error.statusCode === 404) {
      logger.warn('Unturned server data not found', { requestId: req.requestId, serverID });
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

app.listen(port, () => {
  logger.info('Server started', {
    port,
    cacheTtlMs: CACHE_TTL_MS,
    logLevel: logger.level,
    logFormat: logger.format
  });
});
