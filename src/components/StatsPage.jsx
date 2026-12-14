import React, { useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUsers, faServer, faStar } from '@fortawesome/free-solid-svg-icons';
import { faDiscord, faSteam } from '@fortawesome/free-brands-svg-icons';
import { API_URL } from '../config/api';
import { DISCORD_WIDGET_URL, FOUNDED_YEAR } from '../config/siteConfig';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const AnimatedStatNumber = ({ value, format, startAnimation, duration = 1200 }) => {
  const [displayValue, setDisplayValue] = useState(0);
  const currentValueRef = useRef(0);

  useEffect(() => {
    if (!startAnimation || prefersReducedMotion()) return undefined;

    const target = Number(value) || 0;
    const startVal = currentValueRef.current;
    if (target === startVal) return undefined;

    let frameId;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextValue = startVal + (target - startVal) * eased;

      currentValueRef.current = nextValue;
      setDisplayValue(nextValue);

      if (progress < 1) {
        frameId = window.requestAnimationFrame(step);
      } else {
        currentValueRef.current = target;
        setDisplayValue(target);
      }
    };

    frameId = window.requestAnimationFrame(step);
    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, [value, startAnimation, duration]);

  const renderedValue = startAnimation && prefersReducedMotion() ? Number(value) || 0 : displayValue;
  return format(renderedValue);
};

const StatsPage = () => {
  const [activeUsers, setActiveUsers] = useState(0);
  const [totalPlayTime, setTotalPlayTime] = useState(0);
  const [discordMembers, setDiscordMembers] = useState(0);
  const [workshopModsCount, setWorkshopModsCount] = useState(0);
  const [isVisible, setIsVisible] = useState(() => typeof IntersectionObserver === 'undefined');
  const sectionRef = useRef(null);

  useEffect(() => {
    if (isVisible || !sectionRef.current || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, [isVisible]);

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
    <section id="our-stats" ref={sectionRef} className="bg-white dark:bg-[#09090b] py-10 scroll-mt-4 transition-colors duration-200">
      <div className="max-w-[88rem] mx-auto px-4">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-[#fafafa] mb-8 text-center">Our Stats</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
          {stats.map((stat) => (
            <div
              key={stat.id}
              className="p-4 flex flex-col items-center"
            >
              <div className="mb-4">{stat.icon}</div>
              <h2 className="text-4xl font-bold text-gray-800 dark:text-[#fafafa] mb-2 text-center tabular-nums">
                <AnimatedStatNumber
                  value={stat.value}
                  format={stat.format}
                  startAnimation={isVisible}
                />
              </h2>
              <p className="text-gray-600 dark:text-[#a1a1aa] text-center">{stat.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default StatsPage;
