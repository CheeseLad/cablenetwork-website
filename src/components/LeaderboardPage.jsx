import React, { useEffect, useState } from "react";
import { FaUser } from "react-icons/fa";
import { Filter } from "bad-words";
import { API_URL } from "../config/api";

const PlayerAvatar = ({ src, alt }) => {
  const [imgError, setImgError] = useState(false);

  if (!src || imgError) {
    return (
      <div className="w-16 h-16 rounded-full bg-green-200/70 dark:bg-[#1a1a20] flex items-center justify-center mb-4">
        <FaUser className="text-3xl text-green-500" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setImgError(true)}
      className="w-16 h-16 rounded-full object-cover mb-4 border-2 border-green-500"
      loading="lazy"
    />
  );
};

const LeaderboardPage = () => {
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const response = await fetch(`${API_URL}/api/leaderboard`);
        const data = await response.json();
        setLeaderboard(Array.isArray(data) ? data : []);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching leaderboard:", error);
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, []);

  const filter = new Filter();

  const filterProfanity = (name) => {
    try {
      return filter.clean(name || "Anonymous");
    } catch {
      return name || "Anonymous";
    }
  };

  return (
    <div className="bg-white dark:bg-[#09090b] py-10 transition-colors duration-200">
      <div className="max-w-6xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-[#fafafa] mb-8 text-center">
          Economy Leaderboard
        </h1>
        {loading ? (
          <p className="text-center text-gray-600 dark:text-[#a1a1aa]" role="status" aria-busy="true">
            Loading...
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {leaderboard.map((player, index) => {
              const displayName = filterProfanity(player.SteamName || player.CharacterName);
              return (
                <div
                  key={player.SteamID || index}
                  className="bg-green-100 dark:bg-[#131316] dark:border dark:border-[#27272a] rounded-lg shadow-lg p-6 flex flex-col items-center hover:shadow-xl transition-shadow"
                >
                  <PlayerAvatar src={player.AvatarIcon} alt={displayName} />
                  <h2 className="text-2xl font-bold text-gray-800 dark:text-[#fafafa] mb-1 text-center truncate max-w-full">
                    {displayName}
                  </h2>
                  <h2 className="text-3xl font-bold text-gray-800 dark:text-[#fafafa] mb-2">{`$${Number(
                    player.Balance || 0
                  ).toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}`}</h2>
                  <p className="text-gray-600 dark:text-[#a1a1aa] text-center">Rank #{index + 1}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default LeaderboardPage;
