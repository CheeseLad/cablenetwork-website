import React, { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUser, faServer, faStar } from '@fortawesome/free-solid-svg-icons';
import { faDiscord, faSteam } from '@fortawesome/free-brands-svg-icons';
import { API_URL } from '../config/api';
import { DISCORD_WIDGET_URL, FOUNDED_YEAR } from '../config/siteConfig';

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
        const response = await fetch(`${API_URL}/api/workshop-mods`);
        const data = await response.json();
        setWorkshopModsCount(data?.length ?? 0);
      } catch (error) {
        console.error('Error fetching workshop mods count:', error);
      }
    };

    fetchActiveUsers();
    fetchTotalPlayTime();
    fetchDiscordMembers();
    fetchWorkshopModsCount();
  }, []);

  const formatPlayTime = (seconds = 0) => {
    const days = (seconds || 0) / 86400;
    return `${days.toFixed(2)} days`;
  };

  const stats = [
    {
      id: 1,
      icon: <FontAwesomeIcon icon={faUser} className="text-4xl text-green-500" />,
      number: (activeUsers ?? 0).toLocaleString(),
      description: 'Unique Players',
    },
    {
      id: 2,
      icon: <FontAwesomeIcon icon={faSteam} className="text-4xl text-green-500" />,
      number: (workshopModsCount ?? 24).toLocaleString(),
      description: 'Workshop Mods',
    },
    {
      id: 3,
      icon: <FontAwesomeIcon icon={faStar} className="text-4xl text-green-500" />,
      number: formatPlayTime(totalPlayTime),
      description: 'Total Playtime',
    },
    {
      id: 4,
      icon: <FontAwesomeIcon icon={faDiscord} className="text-4xl text-green-500" />,
      number: (discordMembers ?? 0).toLocaleString(),
      description: 'Discord Members Online',
    },
    {
      id: 5,
      icon: <FontAwesomeIcon icon={faServer} className="text-4xl text-green-500" />,
      number: Math.max(1, new Date().getFullYear() - FOUNDED_YEAR).toLocaleString(),
      description: 'Years Online',
    },
  ];

  return (
    <div className="bg-white dark:bg-[#09090b] py-10 transition-colors duration-200">
      <div className="max-w-[88rem] mx-auto px-4">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-[#fafafa] mb-8 text-center">Our Stats</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
          {stats.map((stat) => (
            <div
              key={stat.id}
              className="bg-green-100 dark:bg-[#131316] border border-border-accent rounded-lg shadow-lg p-6 flex flex-col items-center hover:shadow-xl transition-shadow"
            >
              <div className="mb-4">{stat.icon}</div>
              <h2 className="text-4xl font-bold text-gray-800 dark:text-[#fafafa] mb-2 text-center">{stat.number}</h2>
              <p className="text-gray-600 dark:text-[#a1a1aa] text-center">{stat.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StatsPage;
