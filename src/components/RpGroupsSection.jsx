import React, { useState, useEffect, useCallback, useRef } from 'react';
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
import DonatorsCard from './DonatorsCard';

const AUTO_ROTATE_MS = 7000;
const DRAG_THRESHOLD_PX = 50;
const OFFICIAL_GROUPS_INFO =
  'Official Roleplay Groups are overseen and operated by Staff and Management. They carry added benefits and permissions you would not have with a regular roleplay group.';

const RpGroupsSection = ({ groups = RP_GROUPS, autoRotateMs = AUTO_ROTATE_MS, donators }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const dragRef = useRef({
    active: false,
    pointerId: null,
    startX: 0,
    deltaX: 0,
    suppressClick: false,
  });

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

  const handlePointerDown = (e) => {
    if (!hasMultiple) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('a, button, input, textarea, select, h1, h2, h3, h4, h5, h6, p, span')) return;

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      deltaX: 0,
      suppressClick: false,
    };
    setIsDragging(true);
    setDragOffset(0);
    if (e.currentTarget.setPointerCapture) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported (e.g. synthetic events in tests)
      }
    }
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const deltaX = e.clientX - dragRef.current.startX;
    dragRef.current.deltaX = deltaX;
    if (Math.abs(deltaX) > 8) {
      dragRef.current.suppressClick = true;
    }
    setDragOffset(deltaX);
  };

  const finishDrag = (e) => {
    if (!dragRef.current.active) return;
    const { deltaX, pointerId } = dragRef.current;
    dragRef.current.active = false;
    dragRef.current.pointerId = null;

    if (e?.currentTarget?.releasePointerCapture && pointerId !== null) {
      try {
        e.currentTarget.releasePointerCapture(pointerId);
      } catch {
        // Ignore if pointer was not captured
      }
    }

    setIsDragging(false);
    setDragOffset(0);

    if (deltaX <= -DRAG_THRESHOLD_PX) {
      goToNext();
    } else if (deltaX >= DRAG_THRESHOLD_PX) {
      goToPrev();
    }
  };

  const handleClickCapture = (e) => {
    if (dragRef.current.suppressClick) {
      dragRef.current.suppressClick = false;
      e.preventDefault();
      e.stopPropagation();
    }
  };

  useEffect(() => {
    if (!hasMultiple || isPaused || isDragging) return undefined;

    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, autoRotateMs);

    return () => clearInterval(timer);
  }, [hasMultiple, isPaused, isDragging, count, autoRotateMs]);

  if (count === 0) return null;

  return (
    <section
      aria-label="Our Roleplay Groups"
      className="relative py-6 overflow-hidden bg-gradient-to-r from-green-400 to-green-500"
    >
      <div className="max-w-[88rem] mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div
            className="lg:col-span-8 xl:col-span-9 min-w-0"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onFocusCapture={() => setIsPaused(true)}
            onBlurCapture={() => setIsPaused(false)}
          >

            <div className="relative md:px-14">
              {hasMultiple && (
                <>
                  <button
                    type="button"
                    onClick={goToPrev}
                    aria-label="Previous RP group"
                    className="hidden md:flex items-center justify-center w-11 h-11 rounded-full bg-white dark:bg-[#131316] text-gray-900 dark:text-[#fafafa] hover:bg-gray-100 dark:hover:bg-[#1a1a20] shadow-md transition-colors absolute left-0 top-1/2 -translate-y-1/2 z-10 cursor-pointer"
                  >
                    <FontAwesomeIcon icon={faChevronLeft} />
                  </button>
                  <button
                    type="button"
                    onClick={goToNext}
                    aria-label="Next RP group"
                    className="hidden md:flex items-center justify-center w-11 h-11 rounded-full bg-white dark:bg-[#131316] text-gray-900 dark:text-[#fafafa] hover:bg-gray-100 dark:hover:bg-[#1a1a20] shadow-md transition-colors absolute right-0 top-1/2 -translate-y-1/2 z-10 cursor-pointer"
                  >
                    <FontAwesomeIcon icon={faChevronRight} />
                  </button>
                </>
              )}

              <div
                className={`overflow-hidden rounded-xl touch-pan-y ${
                  hasMultiple ? (isDragging ? 'cursor-grabbing select-none' : 'cursor-grab') : ''
                }`}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishDrag}
                onPointerCancel={finishDrag}
                onClickCapture={handleClickCapture}
              >
                <div
                  className={`flex ${isDragging ? 'transition-none' : 'transition-transform duration-500 ease-in-out'}`}
                  style={{ transform: `translateX(calc(-${safeIndex * 100}% + ${dragOffset}px))` }}
                >
                  {groups.map((group) => (
                    <div key={group.id || group.name} className="w-full shrink-0 px-1 sm:px-2">
                      <article className="bg-white dark:bg-[#131316] text-gray-900 dark:text-[#fafafa] rounded-xl shadow-lg p-5 sm:p-6 transition-colors duration-200">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 mb-4 border-b border-gray-200 dark:border-[#27272a]">
                      <div>
                        <h3 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-[#fafafa] cursor-text select-text">
                          {group.name}
                        </h3>
                        {(group.official || group.owner || group.location) && (
                          <div className="flex flex-wrap items-center gap-3 mt-2.5 text-sm">
                            {group.official && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-gray-50 dark:bg-[#1a1a20] text-gray-700 dark:text-[#d4d4d8] font-medium cursor-text select-text">
                                <FontAwesomeIcon icon={faShieldHalved} className="text-green-600 dark:text-green-400" />
                                <span>{group.badge || 'Official Group'}</span>
                              </span>
                            )}
                            {group.owner && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-gray-50 dark:bg-[#1a1a20] text-gray-700 dark:text-[#d4d4d8] font-medium cursor-text select-text">
                                <FontAwesomeIcon icon={faUserTie} className="text-green-600 dark:text-green-400" />
                                <span>Owner: {group.owner}</span>
                              </span>
                            )}
                            {group.location && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-gray-50 dark:bg-[#1a1a20] text-gray-700 dark:text-[#d4d4d8] font-medium cursor-text select-text">
                                <FontAwesomeIcon icon={faLocationDot} className="text-green-600 dark:text-green-400" />
                                <span>Location: {group.location}</span>
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {group.applicationUrl && (
                          <Button
                            href={group.applicationUrl}
                            external
                            variant="primary"
                            aria-label={`${group.applicationLabel || 'Apply Here'} for ${group.name}`}
                          >
                            <FontAwesomeIcon icon={faClipboardList} className="text-lg" />
                            <span>{group.applicationLabel || 'Apply Here'}</span>
                          </Button>
                        )}
                        {group.discordUrl && (
                          <Button
                            href={group.discordUrl}
                            external
                            variant="discord"
                            aria-label={`Join Group Discord for ${group.name}`}
                          >
                            <FontAwesomeIcon icon={faDiscord} className="text-lg" />
                            <span>Join Group Discord</span>
                          </Button>
                        )}
                      </div>
                    </div>

                    {group.description ? (
                      <div className={group.official ? 'grid grid-cols-1 md:grid-cols-5 gap-4' : ''}>
                        <div className={`${group.official ? 'md:col-span-3 ' : ''}bg-gray-50 dark:bg-[#1a1a20] rounded-lg p-4`}>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-green-400 mb-1.5 cursor-text select-text">
                            About This Roleplay Group
                          </h4>
                          <p className="text-gray-700 dark:text-[#d4d4d8] leading-relaxed cursor-text select-text">
                            {group.description}
                          </p>
                        </div>
                        {group.official && (
                          <div className="md:col-span-2 bg-gray-50 dark:bg-[#1a1a20] rounded-lg p-4">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-green-400 mb-1.5 cursor-text select-text">
                              Official Roleplay Groups
                            </h4>
                            <p className="text-gray-700 dark:text-[#d4d4d8] leading-relaxed cursor-text select-text">
                              {OFFICIAL_GROUPS_INFO}
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                        <div className="md:col-span-2 bg-gray-50 dark:bg-[#1a1a20] rounded-lg p-4">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-green-400 mb-1.5 cursor-text select-text">
                            Roleplay Group Purpose
                          </h4>
                          <p className="text-gray-700 dark:text-[#d4d4d8] leading-relaxed cursor-text select-text">
                            {group.purpose}
                          </p>
                        </div>

                        <div className="md:col-span-3 bg-gray-50 dark:bg-[#1a1a20] rounded-lg p-4">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-green-400 mb-1.5 cursor-text select-text">
                            Roleplay Group Backstory
                          </h4>
                          <p className="text-gray-700 dark:text-[#d4d4d8] leading-relaxed cursor-text select-text">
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

              <div className="flex items-center" role="tablist" aria-label="Select RP group">
                {groups.map((group, idx) => (
                  <button
                    key={group.id || idx}
                    type="button"
                    role="tab"
                    aria-selected={idx === safeIndex}
                    aria-label={`Show ${group.name}`}
                    onClick={() => setActiveIndex(idx)}
                    className="group min-w-6 h-6 px-1 inline-flex items-center justify-center cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className={`block h-2.5 rounded-full transition-all ${
                        idx === safeIndex
                          ? 'w-8 bg-white dark:bg-[#131316]'
                          : 'w-2.5 bg-white/45 group-hover:bg-white/75 dark:bg-[#131316]/45 dark:group-hover:bg-[#131316]/75'
                      }`}
                    />
                  </button>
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

          <div className="lg:col-span-4 xl:col-span-3 min-w-0">
            <DonatorsCard donators={donators} />
          </div>
        </div>
      </div>
    </section>
  );
};

export default RpGroupsSection;
