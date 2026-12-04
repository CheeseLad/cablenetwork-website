import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FaCopy, FaCheck } from 'react-icons/fa';
import { API_URL } from '../config/api';

const ServerBanner = () => {
  const [serverData, setServerData] = useState(null);
  const [workshopModCount, setWorkshopModCount] = useState(null);
  const [copiedField, setCopiedField] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [status, setStatus] = useState('offline');

  const handleCopy = async (field, value) => {
    try {
      await navigator.clipboard.writeText(String(value));
      setCopiedField(field);
      setTimeout(() => {
        setCopiedField((current) => (current === field ? null : current));
      }, 1500);
    } catch (err) {
      console.error(`Failed to copy ${field}:`, err);
    }
  };

  useEffect(() => {
    const fetchServerData = async () => {
      try {
        const response = await axios.get(`${API_URL}/api/server`);
        const data = response.data;

        setServerData(data);
        setStatus(data.is_online === '1' ? 'online' : 'offline');
      } catch (err) {
        setError('Failed to fetch server data.');
      } finally {
        setLoading(false);
      }
    };

    const fetchWorkshopModCount = async () => {
      try {
        const response = await axios.get(`${API_URL}/api/workshop-mods`);
        if (Array.isArray(response.data)) {
          setWorkshopModCount(response.data.length);
        }
      } catch (err) {
        console.error('Failed to fetch workshop mod count:', err);
      }
    };

    fetchServerData();
    fetchWorkshopModCount();
  }, []);

  if (loading) {
    return (
      <div className="bg-white dark:bg-[#131316] text-gray-900 dark:text-[#fafafa] shadow-lg rounded-lg px-6 py-8 w-full max-w-6xl 2xl:max-w-xl dark:border dark:border-[#27272a] transition-colors duration-200 flex items-center justify-center text-center">
        <p className="text-lg text-gray-700 dark:text-[#a1a1aa]">Loading...</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="bg-white dark:bg-[#131316] text-gray-900 dark:text-[#fafafa] shadow-lg rounded-lg px-6 py-8 w-full max-w-6xl 2xl:max-w-xl dark:border dark:border-[#27272a] transition-colors duration-200 flex items-center justify-center text-center">
        <p className="text-lg text-red-500 dark:text-red-400">{error}</p>
      </div>
    );
  }

  const {
    id,
    address,
    port,
    hostname,
    players,
    maxplayers,
    score,
    rank,
    map,
    uptime,
    votes,
    version,
    location,
    last_check,
    last_online,
  } = serverData;

  const voteUrl = `https://unturned-servers.net/server/${id}/vote/`;
  const workshopUrl = "/mods";
  const formattedUptime =
    uptime !== undefined && uptime !== null && uptime !== ''
      ? String(uptime).endsWith('%')
        ? uptime
        : `${uptime}%`
      : null;

  return (
    <div className="bg-white dark:bg-[#131316] text-gray-900 dark:text-[#fafafa] shadow-lg rounded-lg px-6 py-8 w-full max-w-6xl 2xl:max-w-xl dark:border dark:border-[#27272a] transition-colors duration-200 flex flex-col">
      <div className="flex items-center justify-between gap-4 mb-4">
        <h2 className="text-4xl font-bold">Server Status</h2>
        <div className="flex items-center gap-2 shrink-0">
          <div className={`w-3.5 h-3.5 rounded-full ${status === 'online' ? 'bg-green-500' : 'bg-red-500'}`} />
          <span className="text-sm font-medium capitalize text-gray-700 dark:text-[#a1a1aa]">{status}</span>
        </div>
      </div>

      <p className="text-lg text-gray-700 dark:text-[#a1a1aa] mb-3">
        <span className="font-semibold text-gray-900 dark:text-[#fafafa]">Name:</span> {hostname}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 mb-4 text-base text-gray-700 dark:text-[#a1a1aa]">
        <p className="flex items-center gap-1.5">
          <span className="font-semibold text-gray-900 dark:text-[#fafafa]">IP:</span>
          <button
            type="button"
            onClick={() => handleCopy('ip', address)}
            title="Click to copy IP"
            className="group inline-flex items-center gap-1.5 text-green-600 dark:text-green-400 hover:text-green-700 dark:hover:text-green-300 font-medium cursor-pointer transition-colors"
          >
            <span className="group-hover:underline">{address}</span>
            {copiedField === 'ip' ? (
              <span className="inline-flex items-center gap-1 text-xs text-green-600 dark:text-green-400">
                <FaCheck className="text-xs" /> Copied
              </span>
            ) : (
              <FaCopy className="text-xs opacity-0 group-hover:opacity-100 transition-opacity" />
            )}
          </button>
        </p>
        <p className="flex items-center gap-1.5">
          <span className="font-semibold text-gray-900 dark:text-[#fafafa]">Port:</span>
          <button
            type="button"
            onClick={() => handleCopy('port', port)}
            title="Click to copy Port"
            className="group inline-flex items-center gap-1.5 text-green-600 dark:text-green-400 hover:text-green-700 dark:hover:text-green-300 font-medium cursor-pointer transition-colors"
          >
            <span className="group-hover:underline">{port}</span>
            {copiedField === 'port' ? (
              <span className="inline-flex items-center gap-1 text-xs text-green-600 dark:text-green-400">
                <FaCheck className="text-xs" /> Copied
              </span>
            ) : (
              <FaCopy className="text-xs opacity-0 group-hover:opacity-100 transition-opacity" />
            )}
          </button>
        </p>
        <p><span className="font-semibold text-gray-900 dark:text-[#fafafa]">Players:</span> {players} / {maxplayers}</p>
        <p><span className="font-semibold text-gray-900 dark:text-[#fafafa]">Map:</span> {map}</p>
        {formattedUptime && (
          <p><span className="font-semibold text-gray-900 dark:text-[#fafafa]">Uptime:</span> {formattedUptime}</p>
        )}
        {version && (
          <p><span className="font-semibold text-gray-900 dark:text-[#fafafa]">Version:</span> {version}</p>
        )}
        {location && (
          <p><span className="font-semibold text-gray-900 dark:text-[#fafafa]">Location:</span> {location}</p>
        )}
        <p><span className="font-semibold text-gray-900 dark:text-[#fafafa]">Vote Rank:</span> #{rank}</p>
        {votes !== undefined && votes !== null && votes !== '' && (
          <p><span className="font-semibold text-gray-900 dark:text-[#fafafa]">Votes:</span> {votes}</p>
        )}
        {score !== undefined && score !== null && score !== '' && (
          <p><span className="font-semibold text-gray-900 dark:text-[#fafafa]">Score:</span> {score}</p>
        )}
      </div>

      {(last_check || last_online) && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-[#a1a1aa] mb-4">
          {last_check && <span>Last Checked: {last_check}</span>}
          {last_online && <span>Last Online: {last_online}</span>}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 mt-auto pt-4">
        <a
          href={`steam://connect/${address}:${port}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block bg-green-500 text-white py-2 px-4 rounded hover:bg-green-600 transition"
        >
          Join Server
        </a>
        <a
          href={voteUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block bg-blue-500 text-white py-2 px-4 rounded hover:bg-blue-600 transition"
        >
          Vote for Server
        </a>
        <a
          href={workshopUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center bg-gray-500 dark:bg-[#27272a] text-white py-2 px-4 rounded hover:bg-gray-600 dark:hover:bg-[#3f3f46] transition"
        >
          View Workshop List
          {workshopModCount !== null && (
            <span className="ml-2 inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded-full bg-white/20 text-white">
              {workshopModCount}
            </span>
          )}
        </a>
      </div>
    </div>
  );
};

export default ServerBanner;
