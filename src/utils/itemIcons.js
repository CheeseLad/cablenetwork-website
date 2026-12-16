const SHOP_PHOTO_IDS = {
  item: new Set([37772, 37783]),
  vehicle: new Set([
    18392, 18393, 18394, 18401, 18402, 18437, 18438,
    36059, 36319, 36398, 36569, 36779, 36839, 37089,
  ]),
};

export const UNTURNED_ICONS_CDN_BASE =
  'https://cdn.jsdelivr.net/gh/CheeseLad/cablenetwork-docs@main/assets/images/unturned-item-icons';

export function getItemIconUrl(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) return null;
  return `${UNTURNED_ICONS_CDN_BASE}/${numericId}.png`;
}

export function getBypassPhotoUrls(asset) {
  const id = Number(asset?.id);
  if (!Number.isInteger(id) || id <= 0) return [];

  const urls = [];
  if (SHOP_PHOTO_IDS[asset?.type]?.has(id)) {
    urls.push(`/bypass-shop/${id}.png`);
  }
  if (asset?.type === 'item') {
    const iconUrl = getItemIconUrl(id);
    if (iconUrl) urls.push(iconUrl);
  }
  return urls;
}

export function getBypassPhotoUrl(asset) {
  return getBypassPhotoUrls(asset)[0] || null;
}
