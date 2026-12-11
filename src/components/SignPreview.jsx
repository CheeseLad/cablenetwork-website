import React, { useMemo, useRef, useCallback, useLayoutEffect, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCopy, faCheck } from '@fortawesome/free-solid-svg-icons';
import { parseUnturnedRichText, simulateUnturnedColor } from '../utils/signRichText';

const MIN_FONT_SIZE = 7;
const MAX_FONT_SIZE = 220;
const DEFAULT_FONT_SIZE = 20;

function renderRunText(run, runIdx) {
  const { rotate, ...rawCssStyle } = run.style;
  const cssStyle = {
    ...rawCssStyle,
    ...(rawCssStyle.color ? { color: simulateUnturnedColor(rawCssStyle.color) } : {}),
    ...(rawCssStyle.backgroundColor
      ? { backgroundColor: simulateUnturnedColor(rawCssStyle.backgroundColor) }
      : {}),
  };

  if (rotate !== undefined && rotate !== 0) {
    // TextMeshPro <rotate> rotates each character individually around its center
    return (
      <span key={runIdx} style={cssStyle}>
        {Array.from(run.text).map((char, charIdx) => (
          <span
            key={charIdx}
            style={{
              display: 'inline-block',
              transform: `rotate(${-rotate}deg)`,
              whiteSpace: 'pre',
            }}
          >
            {char}
          </span>
        ))}
      </span>
    );
  }

  return (
    <span key={runIdx} style={cssStyle}>
      {run.text}
    </span>
  );
}

const SignPreview = ({ content, onCopy, copied = false }) => {
  const parsedLines = useMemo(() => parseUnturnedRichText(content), [content]);
  const isEmpty = !content || content.trim().length === 0;

  const boxRef = useRef(null);
  const textRef = useRef(null);

  const fitTextToSign = useCallback(() => {
    const boxEl = boxRef.current;
    const textEl = textRef.current;
    if (!boxEl || !textEl) return;

    const maxW = boxEl.clientWidth;
    const maxH = boxEl.clientHeight;
    if (maxW <= 0 || maxH <= 0) return;

    if (isEmpty) {
      textEl.style.fontSize = `${DEFAULT_FONT_SIZE}px`;
      return;
    }

    textEl.style.overflowWrap = 'normal';
    textEl.style.wordBreak = 'normal';

    let low = MIN_FONT_SIZE;
    let high = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, maxH));
    let best = MIN_FONT_SIZE;

    // Binary search for the largest font size that fits inside the sign face
    // without breaking unbroken words (matching Unity TextMeshPro auto-sizing)
    for (let i = 0; i < 12; i += 1) {
      const mid = (low + high) / 2;
      textEl.style.fontSize = `${mid}px`;

      const fits = textEl.scrollHeight <= maxH && textEl.scrollWidth <= maxW;
      if (fits) {
        best = mid;
        low = mid;
      } else {
        high = mid;
      }
    }

    const finalSize = Math.floor(best * 10) / 10;
    textEl.style.fontSize = `${finalSize}px`;

    // Only fall back to breaking mid-word if even MIN_FONT_SIZE overflows horizontally
    if (textEl.scrollWidth > maxW) {
      textEl.style.overflowWrap = 'anywhere';
    }
  }, [isEmpty]);

  useLayoutEffect(() => {
    fitTextToSign();
  }, [fitTextToSign, parsedLines]);

  useEffect(() => {
    const boxEl = boxRef.current;
    if (!boxEl || typeof ResizeObserver === 'undefined') return undefined;

    const observer = new ResizeObserver(() => {
      fitTextToSign();
    });
    observer.observe(boxEl);
    return () => observer.disconnect();
  }, [fitTextToSign]);

  return (
    <div
      className="relative rounded-xl overflow-hidden border border-border bg-gray-100 dark:bg-[#131316] select-none transition-colors duration-200"
      data-testid="sign-preview-scene"
    >
      <div className="flex items-center justify-center px-4 sm:px-8 py-4">
        <div className="relative w-full max-w-[440px] aspect-square">
          <img
            src="/sign.webp"
            alt="Unturned Sign Preview"
            draggable={false}
            className="w-full h-full object-contain drop-shadow-md"
          />

          {/* Text overlay aligned to the rectangular sign face of sign.webp */}
          <div
            ref={boxRef}
            className="absolute flex items-center justify-center overflow-hidden"
            style={{
              top: '10.5%',
              left: '12.5%',
              right: '12.5%',
              bottom: '36%',
            }}
          >
            <div
              ref={textRef}
              data-testid="sign-preview-text"
              className="w-full leading-[1.1] font-sans text-[#111111]"
              style={{ fontSize: `${DEFAULT_FONT_SIZE}px` }}
            >
              {isEmpty ? (
                <p className="text-center opacity-50 italic text-sm">
                  Start typing below to preview your Unturned sign...
                </p>
              ) : (
                parsedLines.map((line, lineIdx) => (
                  <div
                    key={lineIdx}
                    style={{
                      textAlign: line.align || 'center',
                      minHeight: '1.2em',
                    }}
                  >
                    {line.runs.length === 0 ? (
                      '\u00A0'
                    ) : (
                      line.runs.map((run, runIdx) => renderRunText(run, runIdx))
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {onCopy && (
        <button
          type="button"
          onClick={onCopy}
          disabled={isEmpty}
          aria-label={copied ? 'Copied sign code' : 'Copy sign code'}
          title={copied ? 'Copied! Paste in Unturned (Ctrl+V)' : 'Copy sign code'}
          className={`absolute bottom-3 right-3 z-20 inline-flex items-center justify-center w-10 h-10 rounded-lg border shadow-sm transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
            copied
              ? 'bg-green-600 border-green-600 text-white'
              : 'bg-white dark:bg-[#1a1a20] border-border text-gray-700 dark:text-[#fafafa] hover:border-green-500 hover:text-green-600 dark:hover:text-green-400'
          }`}
        >
          <FontAwesomeIcon icon={copied ? faCheck : faCopy} className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

export default SignPreview;
