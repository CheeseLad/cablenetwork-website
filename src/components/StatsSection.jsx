import React, { useEffect, useRef, useState } from 'react';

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
  return format ? format(renderedValue) : renderedValue;
};

const DEFAULT_GRID_CLASSES = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
  5: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5',
};

const StatsSection = ({
  id,
  title,
  stats = [],
  animated = false,
  headingLevel = 'h2',
  ariaLabel,
  gridClassName,
  sectionClassName = 'bg-white dark:bg-[#09090b] py-10 scroll-mt-4 transition-colors duration-200',
  containerClassName = 'max-w-[88rem] mx-auto px-4',
}) => {
  const [isVisible, setIsVisible] = useState(() => !animated || typeof IntersectionObserver === 'undefined');
  const sectionRef = useRef(null);

  useEffect(() => {
    if (!animated || isVisible || !sectionRef.current || typeof IntersectionObserver === 'undefined') {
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
  }, [animated, isVisible]);

  const TitleTag = headingLevel === 'h1' ? 'h1' : 'h2';
  const ValueTag = headingLevel === 'h1' ? 'h2' : 'h3';
  const resolvedGridClass =
    gridClassName || DEFAULT_GRID_CLASSES[stats.length] || 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

  const content = (
    <>
      {title && (
        <TitleTag className="text-3xl font-bold text-gray-800 dark:text-[#fafafa] mb-8 text-center">
          {title}
        </TitleTag>
      )}
      <div className={`grid ${resolvedGridClass} gap-6`}>
        {stats.map((stat) => {
          const shouldAnimate = animated && typeof stat.value === 'number';
          const renderedValue = shouldAnimate ? (
            <AnimatedStatNumber
              value={stat.value}
              format={stat.format}
              startAnimation={isVisible}
              duration={stat.duration}
            />
          ) : stat.format ? (
            stat.format(stat.value)
          ) : (
            stat.value
          );

          return (
            <div key={stat.id} className="p-4 flex flex-col items-center">
              {stat.icon && <div className="mb-4">{stat.icon}</div>}
              <ValueTag className="text-4xl font-bold text-gray-800 dark:text-[#fafafa] mb-2 text-center tabular-nums">
                {renderedValue}
              </ValueTag>
              {stat.description && (
                <p className="text-gray-600 dark:text-[#a1a1aa] text-center">{stat.description}</p>
              )}
              {stat.action}
            </div>
          );
        })}
      </div>
    </>
  );

  return (
    <section
      id={id}
      ref={sectionRef}
      aria-label={ariaLabel || title}
      className={sectionClassName}
    >
      {containerClassName ? <div className={containerClassName}>{content}</div> : content}
    </section>
  );
};

export default StatsSection;
