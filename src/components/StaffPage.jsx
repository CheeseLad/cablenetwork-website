import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faDiscord, faSteam } from '@fortawesome/free-brands-svg-icons';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import PageHeader from './PageHeader';
import { DISCORD_INVITE_URL } from '../config/siteConfig';

const staffMembers = [
  {
    name: 'CheeseLad',
    position: 'Server Owner',
    image: '/staff/cheeselad.png',
    steam: 'https://steamcommunity.com/id/tastycheese101',
    discord: 'https://discordapp.com/users/325310653130735618'
  },
  {
    name: 'Beans',
    position: 'Server Manager',
    image: '/staff/beans.png',
    steam: 'https://steamcommunity.com/profiles/76561198906738082',
    discord: 'https://discordapp.com/users/482619303322189834'
  },
  {
    name: 'RoBoT24',
    position: 'Head-Developer',
    image: '/staff/robot24.png',
    steam: 'https://steamcommunity.com/id/gkdjfokskfkskds',
    discord: 'https://discordapp.com/users/1257542885058940950'
  },
  {
    name: 'Papablue',
    position: 'Developer',
    image: '/staff/papablue.png',
    steam: 'https://steamcommunity.com/profiles/76561198312362071',
    discord: 'https://discordapp.com/users/366272939483725824'
  },
  {
    name: 'N1bblehead',
    position: 'Developer',
    image: '/staff/n1bblehead.jpg',
    steam: 'https://steamcommunity.com/profiles/76561198198004595',
    discord: 'https://discordapp.com/users/254806927001780225'
  },
  {
    name: 'Prophet',
    position: 'Head-Of-Staff',
    image: '/staff/prophet.png',
    steam: 'https://steamcommunity.com/profiles/76561198445222957',
    discord: 'https://discordapp.com/users/446427231246614528'
  },
  {
    name: 'Protiska',
    position: 'Moderator',
    image: '/staff/protiska.png',
    steam: 'https://steamcommunity.com/profiles/76561198364596791',
    discord: 'https://discordapp.com/users/691660874997432462'
  },
  {
    name: 'Zyper',
    position: 'Moderator',
    image: '/staff/zyper.png',
    steam: 'https://steamcommunity.com/profiles/76561198304870631',
    discord: 'https://discordapp.com/users/490891823057731585'
  },
];

const StaffPage = () => {
  useDocumentTitle('Staff');
  return (
    <div className="bg-gray-100 dark:bg-[#09090b] p-8 transition-colors duration-200">
      <PageHeader title="Meet Our Staff">
        Fancy joining our excellent team? Apply for staff on our{' '}
        <a
          href={DISCORD_INVITE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-green-500 hover:underline"
        >
          Discord
        </a>
        !
      </PageHeader>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
        {staffMembers.map((member, index) => (
          <div key={index} className="bg-white dark:bg-[#131316] p-6 rounded-lg shadow-lg border border-border flex flex-col items-center">
            <img
              src={member.image}
              alt={member.name}
              width={128}
              height={128}
              loading="lazy"
              decoding="async"
              className="w-32 h-32 rounded-full object-cover mb-4 bg-gray-200 dark:bg-[#1a1a20]"
            />
            <h3 className="text-xl font-semibold mb-1 text-gray-900 dark:text-[#fafafa]">{member.name}</h3>
            <p className="text-gray-500 dark:text-[#a1a1aa] mb-4">{member.position}</p>
            <div className="flex space-x-4">
              {member.steam && (
                <a
                  href={member.steam}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-3xl text-gray-600 dark:text-[#a1a1aa] hover:text-green-500 dark:hover:text-green-400"
                >
                  <FontAwesomeIcon icon={faSteam} />
                </a>
              )}
              {member.discord && (
                <a
                  href={member.discord}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-3xl text-gray-600 dark:text-[#a1a1aa] hover:text-green-500 dark:hover:text-green-400"
                >
                  <FontAwesomeIcon icon={faDiscord} />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StaffPage;