import React, { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUsers, faServer, faStar } from '@fortawesome/free-solid-svg-icons';
import { faDiscord, faSteam } from '@fortawesome/free-brands-svg-icons';
import { API_URL } from '../config/api';
import { fetchWorkshopMods } from '../utils/workshopMods';
import { DISCORD_WIDGET_URL, FOUNDED_YEAR } from '../config/siteConfig';
import StatsSection from './StatsSection';

const StatsPage = () => {
  const [activeUsers, setActiveUsers] = useState(0);
  const [totalPlayTime, setTotalPlayTime] = useState(0);
  const [discordMembers, setDiscordMembers] = useState(0);
  const [workshopModsCount, setWorkshopModsCount] = useState(0);

  useEffect(() => {
    const fetchActiveUsers = async () => {
      try {
        const response = await fetch(`${API_URL}/api/active-users`);
        const data = await response.json();
        setActiveUsers(data?.activeUsersCount ?? 0);
      } catch (error) {
        console.error('Error fetching active users count:', error);
      }
    };

    const fetchTotalPlayTime = async () => {
      try {
        const response = await fetch(`${API_URL}/api/total-playtime`);
        const data = await response.json();
        setTotalPlayTime(data?.totalPlayTime ?? 0);
      } catch (error) {
        console.error('Error fetching total playtime:', error);
      }
    };

    const fetchDiscordMembers = async () => {
      try {
        const response = await fetch(DISCORD_WIDGET_URL);
        const data = await response.json();
        setDiscordMembers(data?.presence_count || data?.members?.length || 0);
      } catch (error) {
        console.error('Error fetching Discord members count:', error);
      }
    };

    const fetchWorkshopModsCount = async () => {
      try {
        const mods = await fetchWorkshopMods();
        setWorkshopModsCount(mods.length);
      } catch (error) {
        console.error('Error fetching workshop mods count:', error);
      }
    };

    fetchActiveUsers();
    fetchTotalPlayTime();
    fetchDiscordMembers();
    fetchWorkshopModsCount();
  }, []);

  const formatInteger = (n) => Math.round(n).toLocaleString();
  const formatDays = (days) => `${days.toFixed(2)} days`;

  const stats = [
    {
      id: 1,
      icon: <FontAwesomeIcon icon={faUsers} className="text-4xl text-green-500" />,
      value: activeUsers ?? 0,
      format: formatInteger,
      description: 'Unique Players',
    },
    {
      id: 2,
      icon: <FontAwesomeIcon icon={faSteam} className="text-4xl text-green-500" />,
      value: workshopModsCount ?? 0,
      format: formatInteger,
      description: 'Workshop Mods',
    },
    {
      id: 3,
      icon: <FontAwesomeIcon icon={faStar} className="text-4xl text-green-500" />,
      value: (totalPlayTime || 0) / 86400,
      format: formatDays,
      description: 'Total Playtime',
    },
    {
      id: 4,
      icon: <FontAwesomeIcon icon={faDiscord} className="text-4xl text-green-500" />,
      value: discordMembers ?? 0,
      format: formatInteger,
      description: 'Discord Members Online',
    },
    {
      id: 5,
      icon: <FontAwesomeIcon icon={faServer} className="text-4xl text-green-500" />,
      value: Math.max(1, new Date().getFullYear() - FOUNDED_YEAR),
      format: formatInteger,
      description: 'Years Online',
    },
  ];

  return (
    <StatsSection
      id="our-stats"
      title="Our Stats"
      headingLevel="h1"
      stats={stats}
      animated
    />
  );
};

export default StatsPage;
