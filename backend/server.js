const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const axios = require('axios');

require('dotenv').config(); 

const app = express();

const port = 5000;
const apiKey = process.env.STEAM_API_KEY;
const collectionId = process.env.STEAM_WORKSHOP_COLLECTION_ID;
const UapiKey = process.env.UNTURNED_API_KEY;
const serverID = process.env.SERVER_ID;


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

app.get('/', (req, res) => {
  res.send('Cable Network Website API');
});

app.get('/api/leaderboard', (req, res) => {
  const query = `
    SELECT e.SteamID, e.Balance, m.CharacterName
    FROM Economy e
    JOIN Moderation_PlayerInfo m ON e.SteamID = m.PlayerID
    ORDER BY e.Balance DESC
    LIMIT 10;
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error('Error fetching data:', err);
      res.status(500).json({ error: 'Database error' });
      return;
    }
    res.json(results);
  });
});

app.get('/api/active-users', (req, res) => {
  const query = `
    SELECT COUNT(*) AS activeUsersCount 
    FROM Moderation_PlayerInfo;
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error('Error fetching active users count:', err);
      res.status(500).json({ error: 'Database error' });
      return;
    }
    res.json({ activeUsersCount: results[0].activeUsersCount });
  });
});

app.get('/api/total-playtime', (req, res) => {
  const query = `
    SELECT SUM(PlayTime) AS totalPlayTime 
    FROM Moderation_PlayerInfo;
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error('Error fetching total playtime:', err);
      res.status(500).json({ error: 'Database error' });
      return;
    }
    res.json({ totalPlayTime: results[0].totalPlayTime });
  });
});

const ALLOWED_ITEM_SORT_COLUMNS = ['Id', 'ItemName', 'Selling', 'Buying'];

app.get('/api/items', (req, res) => {
  const { sortBy = 'Id', sortOrder = 'asc', search = '' } = req.query;
  const safeSortBy = ALLOWED_ITEM_SORT_COLUMNS.includes(sortBy) ? sortBy : 'Id';
  const safeSortOrder = String(sortOrder).toLowerCase() === 'desc' ? 'DESC' : 'ASC';

  const query = `
    SELECT Id, ItemName, Selling, Buying
    FROM CCRP_ItemShop
    WHERE ItemName LIKE ?
    ORDER BY \`${safeSortBy}\` ${safeSortOrder}
  `;

  itemShopDb.query(query, [`%${search}%`], (err, results) => {
    if (err) {
      console.error('Error fetching item shop data:', err);
      res.status(500).json({ error: 'Database error' });
      return;
    }
    res.json(results);
  });
});

app.get('/api/workshop-mods', async (req, res) => {
  try {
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

    const mods = modDetailsResponses.flatMap(response => response.data.response.publishedfiledetails);

    res.json(mods);
  } catch (error) {
    console.error('Error fetching workshop mods:', error);
    res.status(500).json({ error: 'Failed to fetch workshop mods' });
  }
});

app.get('/api/server', async (req, res) => {

  try {
    const response = await axios.get(`https://unturned-servers.net/api/?object=servers&element=detail&key=${UapiKey}`);
    const data = response.data;

    if (data && data.id === serverID) {
      res.json({
        id: data.id,
        address: data.address,
        port: data.port,
        hostname: data.hostname,
        players: data.players,
        maxplayers: data.maxplayers,
        score: data.score,
        rank: data.rank,
        map: data.map,
        is_online: data.is_online
      });
    } else {
      res.status(404).json({ error: 'Server data not found.' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch server data.' });
  }
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
