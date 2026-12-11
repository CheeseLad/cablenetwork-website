import React, { useState, useEffect, useCallback } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faLocationDot,
  faUserTie,
  faChevronLeft,
  faChevronRight,
  faShieldHalved,
  faClipboardList,
} from '@fortawesome/free-solid-svg-icons';
import { faDiscord } from '@fortawesome/free-brands-svg-icons';
import { RP_GROUPS } from '../config/rpGroups';
import Button from './Button';

const AUTO_ROTATE_MS = 7000;
const OFFICIAL_GROUPS_INFO =
  'Official Roleplay Groups are overseen and operated by Staff and Management. They carry added benefits and permissions you would not have with a regular roleplay group.';

const RpGroupsSection = ({ groups = RP_GROUPS, autoRotateMs = AUTO_ROTATE_MS }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const count = groups.length;
  const hasMultiple = count > 1;
  const safeIndex = count > 0 ? activeIndex % count : 0;

  const goToNext = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  const goToPrev = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  useEffect(() => {
    if (!hasMultiple || isPaused) return undefined;

    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, autoRotateMs);

    return () => clearInterval(timer);
  }, [hasMultiple, isPaused, count, autoRotateMs]);

  if (count === 0) return null;

  return (
    <section
      aria-label="Roleplay Groups"
      className="relative py-6 overflow-hidden bg-gradient-to-r from-green-400 to-green-500"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
    >
      <div className="max-w-6xl mx-auto px-4">
        <div className="text-center mb-4">
          <h2 className="text-3xl font-bold text-white dark:text-[#131316]">Roleplay Groups</h2>
        </div>

        <div className="relative">
          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={goToPrev}
                aria-label="Previous RP group"
                className="hidden md:flex items-center justify-center w-11 h-11 rounded-full bg-white dark:bg-[#131316] text-gray-900 dark:text-[#fafafa] hover:bg-gray-100 dark:hover:bg-[#1a1a20] shadow-md transition-colors absolute left-0 top-1/2 -translate-y-1/2 -translate-x-2 lg:-translate-x-5 z-10 cursor-pointer"
              >
                <FontAwesomeIcon icon={faChevronLeft} />
              </button>
              <button
                type="button"
                onClick={goToNext}
                aria-label="Next RP group"
                className="hidden md:flex items-center justify-center w-11 h-11 rounded-full bg-white dark:bg-[#131316] text-gray-900 dark:text-[#fafafa] hover:bg-gray-100 dark:hover:bg-[#1a1a20] shadow-md transition-colors absolute right-0 top-1/2 -translate-y-1/2 translate-x-2 lg:translate-x-5 z-10 cursor-pointer"
              >
                <FontAwesomeIcon icon={faChevronRight} />
              </button>
            </>
          )}

          <div className="overflow-hidden rounded-xl">
            <div
              className="flex transition-transform duration-500 ease-in-out"
              style={{ transform: `translateX(-${safeIndex * 100}%)` }}
            >
              {groups.map((group) => (
                <div key={group.id || group.name} className="w-full shrink-0 px-1 sm:px-2">
                  <article className="max-w-5xl mx-auto bg-white dark:bg-[#131316] text-gray-900 dark:text-[#fafafa] rounded-xl shadow-lg p-5 sm:p-6 transition-colors duration-200">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 mb-4 border-b border-gray-200 dark:border-[#27272a]">
                      <div>
                        <h3 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-[#fafafa]">
                          {group.name}
                        </h3>
                        {(group.official || group.owner || group.location) && (
                          <div className="flex flex-wrap items-center gap-3 mt-2.5 text-sm">
                            {group.official && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gray-100 dark:bg-[#1a1a20] text-gray-700 dark:text-[#d4d4d8] font-medium">
                                <FontAwesomeIcon icon={faShieldHalved} className="text-green-600 dark:text-green-400" />
                                <span>{group.badge || 'Official Group'}</span>
                              </span>
                            )}
                            {group.owner && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gray-100 dark:bg-[#1a1a20] text-gray-700 dark:text-[#d4d4d8] font-medium">
                                <FontAwesomeIcon icon={faUserTie} className="text-green-600 dark:text-green-400" />
                                <span>Owner: {group.owner}</span>
                              </span>
                            )}
                            {group.location && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gray-100 dark:bg-[#1a1a20] text-gray-700 dark:text-[#d4d4d8] font-medium">
                                <FontAwesomeIcon icon={faLocationDot} className="text-green-600 dark:text-green-400" />
                                <span>Location: {group.location}</span>
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {group.applicationUrl && (
                          <Button href={group.applicationUrl} external variant="primary">
                            <FontAwesomeIcon icon={faClipboardList} className="text-lg" />
                            <span>{group.applicationLabel || 'Apply Here'}</span>
                          </Button>
                        )}
                        {group.discordUrl && (
                          <Button href={group.discordUrl} external variant="discord">
                            <FontAwesomeIcon icon={faDiscord} className="text-lg" />
                            <span>Join Group Discord</span>
                          </Button>
                        )}
                      </div>
                    </div>

                    {group.description ? (
                      <div className={group.official ? 'grid grid-cols-1 md:grid-cols-5 gap-4' : ''}>
                        <div className={`${group.official ? 'md:col-span-3 ' : ''}bg-gray-50 dark:bg-[#1a1a20] rounded-lg p-4`}>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-green-400 mb-1.5">
                            About This Group
                          </h4>
                          <p className="text-gray-700 dark:text-[#d4d4d8] leading-relaxed">
                            {group.description}
                          </p>
                        </div>
                        {group.official && (
                          <div className="md:col-span-2 bg-gray-50 dark:bg-[#1a1a20] rounded-lg p-4">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-green-400 mb-1.5">
                              Official Roleplay Groups
                            </h4>
                            <p className="text-gray-700 dark:text-[#d4d4d8] leading-relaxed">
                              {OFFICIAL_GROUPS_INFO}
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                        <div className="md:col-span-2 bg-gray-50 dark:bg-[#1a1a20] rounded-lg p-4">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-green-400 mb-1.5">
                            Group Purpose
                          </h4>
                          <p className="text-gray-700 dark:text-[#d4d4d8] leading-relaxed">
                            {group.purpose}
                          </p>
                        </div>

                        <div className="md:col-span-3 bg-gray-50 dark:bg-[#1a1a20] rounded-lg p-4">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-green-400 mb-1.5">
                            Group Backstory
                          </h4>
                          <p className="text-gray-700 dark:text-[#d4d4d8] leading-relaxed">
                            {group.backstory}
                          </p>
                        </div>
                      </div>
                    )}
                  </article>
                </div>
              ))}
            </div>
          </div>

          {hasMultiple && (
            <div className="flex items-center justify-center gap-4 mt-4">
              <button
                type="button"
                onClick={goToPrev}
                aria-label="Previous RP group"
                className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-full bg-white dark:bg-[#131316] text-gray-900 dark:text-[#fafafa] hover:bg-gray-100 dark:hover:bg-[#1a1a20] shadow-md transition-colors"
              >
                <FontAwesomeIcon icon={faChevronLeft} />
              </button>

              <div className="flex items-center gap-2" role="tablist" aria-label="Select RP group">
                {groups.map((group, idx) => (
                  <button
                    key={group.id || idx}
                    type="button"
                    role="tab"
                    aria-selected={idx === safeIndex}
                    aria-label={`Show ${group.name}`}
                    onClick={() => setActiveIndex(idx)}
                    className={`h-2.5 rounded-full transition-all cursor-pointer ${
                      idx === safeIndex
                        ? 'w-8 bg-white dark:bg-[#131316]'
                        : 'w-2.5 bg-white/45 hover:bg-white/75 dark:bg-[#131316]/45 dark:hover:bg-[#131316]/75'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={goToNext}
                aria-label="Next RP group"
                className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-full bg-white dark:bg-[#131316] text-gray-900 dark:text-[#fafafa] hover:bg-gray-100 dark:hover:bg-[#1a1a20] shadow-md transition-colors"
              >
                <FontAwesomeIcon icon={faChevronRight} />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default RpGroupsSection;
