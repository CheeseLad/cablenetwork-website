import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { API_URL } from '../config/api';
import PageHeader from './PageHeader';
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
    const fetchMods = async () => {
      try {
        const response = await axios.get(`${API_URL}/api/workshop-mods`);
        setMods(response.data || []);
        setLoading(false);
      } catch {
        setError('Failed to fetch workshop mods');
        setLoading(false);
      }
    };

    fetchMods();
  }, []);

  return (
    <div className="container mx-auto px-4 py-8 transition-colors duration-200">
      <PageHeader
        title="Server Workshop Mods"
        subtitle="Curious to know what mods we use? Check out the full list down below!"
      />
      <div className="flex justify-center pb-4">
        <a
          href={STEAM_WORKSHOP_COLLECTION_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mb-4 inline-block bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700"
        >
          View Steam Workshop Collection
        </a>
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
              className="w-full h-48 object-cover"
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
              <div className="mt-auto pt-4 flex justify-center">
                <a
                  href={`/mod-ids/${mod.publishedfileid}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700 mx-2"
                >
                  View Mod IDs
                </a>
                <a
                  href={getSteamWorkshopItemUrl(mod.publishedfileid)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700"
                >
                  Visit Workshop Page
                </a>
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
