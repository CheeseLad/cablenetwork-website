const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const axios = require('axios');
const { InMemoryCache } = require('./cache');

require('dotenv').config(); 

const app = express();
const CACHE_TTL_MS = 30 * 1000;
const apiCache = new InMemoryCache({ ttlMs: CACHE_TTL_MS, maxEntries: 500, cleanupIntervalMs: CACHE_TTL_MS });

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

const db = mysql.createPool({
  host: process.env.UNTURNED_SERVER_DATABASE_HOST,
  user: process.env.UNTURNED_SERVER_DATABASE_USER,
  password: process.env.UNTURNED_SERVER_DATABASE_PASSWORD,
  database: process.env.UNTURNED_SERVER_DATABASE_NAME,
  waitForConnections: true,
  connectionLimit: 100,
  queueLimit: 0,
  connectTimeout: 10000
});

const getItemShopDbConfig = () => {
  const poolDefaults = {
    waitForConnections: true,
    connectionLimit: 100,
    queueLimit: 0,
    connectTimeout: 10000
  };

  if (process.env.ITEM_SHOP_DATABASE_URL) {
    const parsedUrl = new URL(process.env.ITEM_SHOP_DATABASE_URL);
    return {
      ...poolDefaults,
      host: parsedUrl.hostname,
      port: parsedUrl.port ? Number(parsedUrl.port) : 3306,
      user: decodeURIComponent(parsedUrl.username),
      password: decodeURIComponent(parsedUrl.password),
      database: parsedUrl.pathname.replace(/^\//, '')
    };
  }

  return {
    ...poolDefaults,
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
    console.error('MySQL connection test failed:', err.message || err);
  } else {
    console.log('Connected to MySQL database via connection pool.');
  }
});

db.on('error', (err) => {
  console.error('MySQL pool error:', err);
});

itemShopDb.query('SELECT 1', (err) => {
  if (err) {
    console.error('Item Shop MySQL connection test failed:', err.message || err);
  } else {
    console.log('Connected to Item Shop MySQL database via connection pool.');
  }
});

itemShopDb.on('error', (err) => {
  console.error('Item Shop MySQL pool error:', err);
});

const queryPool = (pool, sql, params = []) =>
  new Promise((resolve, reject) => {
    pool.query(sql, params, (err, results) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(results);
    });
  });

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
    const results = await apiCache.getOrSet('leaderboard', () => queryPool(itemShopDb, query));
    res.json(results);
  } catch (err) {
    console.error('Error fetching leaderboard data:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

app.get('/api/active-users', async (req, res) => {
  const query = `
    SELECT COUNT(*) AS activeUsersCount
    FROM CCRP_Economy;
  `;

  try {
    const data = await apiCache.getOrSet('active-users', async () => {
      const results = await queryPool(itemShopDb, query);
      return { activeUsersCount: results[0].activeUsersCount };
    });
    res.json(data);
  } catch (err) {
    console.error('Error fetching active users count:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

app.get('/api/total-playtime', async (req, res) => {
  if (!pterodactylApiKey) {
    console.error('PTERODACTYL_API_KEY is not configured.');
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
          console.error('Error fetching total playtime from Playtime.json:', err.response?.data || err.message || err);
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
    const allItems = await apiCache.getOrSet('items', () => queryPool(itemShopDb, query));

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
    console.error('Error fetching item shop data:', err);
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
    console.error('Error fetching workshop mods:', error);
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
      res.status(404).json({ error: 'Server data not found.' });
      return;
    }
    res.status(500).json({ error: 'Failed to fetch server data.' });
  }
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
