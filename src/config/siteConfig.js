export const SITE_NAME = 'Cable Creative Roleplay';
export const FOUNDED_YEAR = 2020;

export const DISCORD_GUILD_ID = '702877615136178326';
export const DISCORD_INVITE_URL = 'https://discord.gg/cable-network-702877615136178326';
export const DISCORD_WIDGET_URL = `https://discord.com/api/guilds/${DISCORD_GUILD_ID}/widget.json`;

export const STORE_URL = 'https://cable-network.tebex.store';

export const STEAM_WORKSHOP_COLLECTION_ID = '3815472176';
export const STEAM_WORKSHOP_COLLECTION_URL = `https://steamcommunity.com/sharedfiles/filedetails/?id=${STEAM_WORKSHOP_COLLECTION_ID}`;
export const getSteamWorkshopItemUrl = (id) =>
  `https://steamcommunity.com/sharedfiles/filedetails/?id=${id}`;

export const SERVER_ADDRESS = '78.108.218.150';
export const SERVER_PORT = '27017';
export const SERVER_CONNECT_URL = `steam://connect/${SERVER_ADDRESS}:${SERVER_PORT}`;

export const AUTHOR_GITHUB_URL = 'https://github.com/CheeseLad';

export const SITE_LINKS = {
  store: STORE_URL,
  discord: DISCORD_INVITE_URL,
  workshop: STEAM_WORKSHOP_COLLECTION_URL,
  connect: SERVER_CONNECT_URL,
};
