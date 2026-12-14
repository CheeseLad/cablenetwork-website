import React, { useState, useRef, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart, faStar } from '@fortawesome/free-solid-svg-icons';
import { DONATORS } from '../config/donators';
import { STORE_URL } from '../config/siteConfig';

const normalizeDonator = (entry, index) => {
  if (typeof entry === 'string') {
    return { id: `${entry}-${index}`, name: entry, tier: null };
  }
  return {
    id: entry.id || `${entry.name}-${index}`,
    name: entry.name,
    tier: entry.tier || null,
  };
};

const DonatorsListItems = ({ items, keyPrefix = 'primary' }) => (
  <ul className="space-y-2 pb-2">
    {items.map((donator) => (
      <li
        key={`${keyPrefix}-${donator.id}`}
        className="flex items-center justify-between gap-2 bg-gray-50 dark:bg-[#1a1a20] rounded-lg px-3.5 py-2 text-sm font-medium text-gray-800 dark:text-[#fafafa]"
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          <FontAwesomeIcon
            icon={faStar}
            className="text-green-600 dark:text-green-400 text-xs shrink-0"
          />
          <span className="truncate">{donator.name}</span>
        </span>
        {donator.tier && (
          <span className="shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400">
            {donator.tier}
          </span>
        )}
      </li>
    ))}
  </ul>
);

const shuffleItems = (list) => {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

const SCROLL_SPEED_PX_PER_SEC = 22;

const wrapOffset = (value, height) => {
  if (height <= 0) return 0;
  return ((value % height) + height) % height;
};

const DonatorsCard = ({ donators = DONATORS }) => {
  const [items] = useState(() =>
    shuffleItems(
      (Array.isArray(donators) ? donators : [])
        .filter(Boolean)
        .map(normalizeDonator)
        .filter((d) => Boolean(d.name))
    )
  );
  const [isDragging, setIsDragging] = useState(false);

  const trackRef = useRef(null);
  const primaryListRef = useRef(null);
  const offsetRef = useRef(0);
  const dragRef = useRef({
    active: false,
    pointerId: null,
    startY: 0,
    startOffset: 0,
  });

  const getLoopHeight = () => primaryListRef.current?.offsetHeight || 0;

  const applyTransform = () => {
    if (trackRef.current) {
      trackRef.current.style.transform = `translate3d(0, -${offsetRef.current}px, 0)`;
    }
  };

  useEffect(() => {
    if (items.length === 0) return undefined;
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }

    let frameId;
    let lastTime = performance.now();

    const step = (now) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      if (!dragRef.current.active) {
        const loopHeight = getLoopHeight();
        if (loopHeight > 0) {
          offsetRef.current = wrapOffset(
            offsetRef.current + SCROLL_SPEED_PX_PER_SEC * dt,
            loopHeight
          );
          applyTransform();
        }
      }

      frameId = window.requestAnimationFrame(step);
    };

    frameId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frameId);
  }, [items.length]);

  const handlePointerDown = (e) => {
    if (items.length === 0) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      startOffset: offsetRef.current,
    };
    setIsDragging(true);

    if (e.currentTarget.setPointerCapture) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported
      }
    }
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const deltaY = e.clientY - dragRef.current.startY;
    const loopHeight = getLoopHeight();
    offsetRef.current =
      loopHeight > 0
        ? wrapOffset(dragRef.current.startOffset - deltaY, loopHeight)
        : Math.max(0, dragRef.current.startOffset - deltaY);
    applyTransform();
  };

  const finishDrag = (e) => {
    if (!dragRef.current.active) return;
    const { pointerId } = dragRef.current;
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
  };

  return (
    <aside
      aria-label="Thank You to Our Donators"
      className="bg-white dark:bg-[#131316] text-gray-900 dark:text-[#fafafa] rounded-xl shadow-lg p-5 sm:p-6 transition-colors duration-200 flex flex-col h-full"
    >
      <div className="pb-3 mb-3 border-b border-gray-200 dark:border-[#27272a]">
        <h3 className="text-xl font-bold text-gray-900 dark:text-[#fafafa] flex items-center gap-2">
          {/*<FontAwesomeIcon icon={faHeart} className="text-green-600 dark:text-green-400" />*/}
          <span>Thanks To Our Donators</span>
        </h3>
        <p className="text-xs text-gray-600 dark:text-[#a1a1aa] mt-1">
          Your help keeps the server running! Support us by donating on our store{' '}
          <a
            href={STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-green-600 dark:text-green-400 hover:underline"
          >
            here!
          </a>
        </p>
      </div>

        <div
          className={`donators-marquee relative flex-1 min-h-[12rem] max-h-[16rem] lg:max-h-[18rem] overflow-hidden motion-reduce:overflow-y-auto touch-pan-x ${
            items.length > 0 ? (isDragging ? 'cursor-grabbing select-none' : 'cursor-grab') : ''
          }`}
          tabIndex={0}
          aria-label="Scrolling list of donators"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-6 bg-gradient-to-b from-white dark:from-[#131316] to-transparent z-10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-white dark:from-[#131316] to-transparent z-10"
          />

          <div ref={trackRef} className="pt-2 will-change-transform">
            <div ref={primaryListRef}>
              <DonatorsListItems items={items} keyPrefix="primary" />
            </div>
            <div aria-hidden="true" className="motion-reduce:hidden">
              <DonatorsListItems items={items} keyPrefix="clone" />
            </div>
          </div>
        </div>

     
    </aside>
  );
};

export default DonatorsCard;
