import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSteam } from '@fortawesome/free-brands-svg-icons';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { fetchWorkshopMods } from '../utils/workshopMods';
import PageHeader from './PageHeader';
import Button from './Button';
import {
  STEAM_WORKSHOP_COLLECTION_URL,
  getSteamWorkshopItemUrl,
} from '../config/siteConfig';

const DEFAULT_MOD_IMAGE = '/mods/default.png';
const REPLACED_PREVIEW_HASHES = [
  '354F723118D3C35E80B6841B7164211F4CF7DA78',
];

const getModPreviewUrl = (previewUrl) => {
  if (!previewUrl) return '/backgrounds/background1.jpg';
  const upperUrl = previewUrl.toUpperCase();
  if (REPLACED_PREVIEW_HASHES.some((hash) => upperUrl.includes(hash))) {
    return DEFAULT_MOD_IMAGE;
  }
  return previewUrl;
};

const SteamWorkshopGrid = () => {
  useDocumentTitle('Workshop Mods');
  const [mods, setMods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const loadMods = async () => {
      try {
        const data = await fetchWorkshopMods();
        if (!cancelled) {
          setMods(data);
        }
      } catch {
        if (!cancelled) {
          setError('Failed to fetch workshop mods');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadMods();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="container mx-auto px-4 py-8 transition-colors duration-200">
      <PageHeader
        title="Server Workshop Mods"
        subtitle="Curious to know what mods we use? Check out the full list down below!"
      />
      <div className="flex justify-center pb-4">
        <Button href={STEAM_WORKSHOP_COLLECTION_URL} external className="mb-4">
          View Steam Workshop Collection
        </Button>
      </div>

      {loading ? (
        <p className="text-center py-10 text-gray-600 dark:text-[#a1a1aa]" role="status" aria-busy="true">
          Loading...
        </p>
      ) : error ? (
        <div className="text-center text-red-500 py-10">{error}</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {mods.map((mod) => (
          <div key={mod.publishedfileid} className="bg-white dark:bg-[#131316] shadow-md rounded-lg overflow-hidden border border-border flex flex-col">
            <img
              src={getModPreviewUrl(mod.preview_url)}
              alt={mod.title || 'No Title'}
              loading="lazy"
              decoding="async"
              className="w-full h-48 object-cover bg-gray-100 dark:bg-[#1a1a20]"
            />
            <div className="p-4 flex flex-col flex-1">
              <h2 className="font-bold text-xl mb-2 text-gray-900 dark:text-[#fafafa]">{mod.title || 'No Title'}</h2>
              {/*<p className="text-gray-700 dark:text-[#a1a1aa] text-base mb-2">
                {mod.file_description
                  ? stripTags(mod.file_description).split('\n').slice(0, 3).join('\n')
                  : 'No Description Available'}
              </p>
              <div className="text-gray-600 dark:text-[#a1a1aa] text-sm mb-2">
                <p><strong>Author:</strong> {mod.creator || 'No Author'}</p>
                <p><strong>Rating:</strong> {mod.vote_data ? (mod.vote_data.score * 100).toFixed(2) + '%' : 'No ratings'}</p>
              </div> */}
              <div className="mt-auto pt-4 flex items-stretch justify-between gap-2">
                <Button href={`/mod-ids/${mod.publishedfileid}`} external>
                  View Mod IDs
                </Button>
                <Button
                  href={getSteamWorkshopItemUrl(mod.publishedfileid)}
                  external
                  variant="blue"
                  aria-label="Visit Workshop Page"
                  title="Visit Workshop Page"
                >
                  <FontAwesomeIcon icon={faSteam} className="w-5 h-5 text-white" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </div>
        ))}
        </div>
      )}
    </div>
  );
};

export default SteamWorkshopGrid;
