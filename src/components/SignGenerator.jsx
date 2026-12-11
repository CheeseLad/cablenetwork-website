import React, { useState, useRef, useMemo, useCallback } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBold,
  faItalic,
  faUnderline,
  faStrikethrough,
  faAlignLeft,
  faAlignCenter,
  faAlignRight,
  faTrash,
  faWandMagicSparkles,
  faUndo,
  faRedo,
  faHighlighter,
  faCompress,
  faChevronDown,
  faChevronUp,
  faSubscript,
  faSuperscript,
  faPalette,
  faBookOpen,
} from '@fortawesome/free-solid-svg-icons';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import PageHeader from './PageHeader';
import SignPreview from './SignPreview';
import {
  SIGN_CHAR_LIMIT,
  COLOR_SWATCHES,
  GRADIENT_PRESETS,
  stripRichTextTags,
  optimizeRichText,
  generateGradientText,
  wrapSelection,
} from '../utils/signRichText';

const DEFAULT_SIGN_TEXT = '';

const TAG_REFERENCE = [
  { label: 'Bold', syntax: '<b>Text</b>', open: '<b>', close: '</b>' },
  { label: 'Italic', syntax: '<i>Text</i>', open: '<i>', close: '</i>' },
  { label: 'Underline', syntax: '<u>Text</u>', open: '<u>', close: '</u>' },
  { label: 'Strikethrough', syntax: '<s>Text</s>', open: '<s>', close: '</s>' },
  { label: 'Short Hex Color', syntax: '<#22c55e>Text</color>', open: '<#22c55e>', close: '</color>' },
  { label: 'Named Color', syntax: '<color=red>Text</color>', open: '<color=red>', close: '</color>' },
  { label: 'Highlight', syntax: '<mark=#facc1555>Text</mark>', open: '<mark=#facc1555>', close: '</mark>' },
  { label: 'Opacity / Alpha', syntax: '<alpha=#80>Text', open: '<alpha=#80>', close: '' },
  { label: 'Align Center', syntax: '<align=center>Text</align>', open: '<align=center>', close: '</align>' },
  { label: 'Uppercase', syntax: '<allcaps>Text</allcaps>', open: '<allcaps>', close: '</allcaps>' },
  { label: 'Small Caps', syntax: '<smallcaps>Text</smallcaps>', open: '<smallcaps>', close: '</smallcaps>' },
  { label: 'Rotate Chars', syntax: '<rotate=15>Text</rotate>', open: '<rotate=15>', close: '</rotate>' },
  { label: 'Char Spacing', syntax: '<cspace=0.2em>Text</cspace>', open: '<cspace=0.2em>', close: '</cspace>' },
  { label: 'Line Break', syntax: '<br>', open: '<br>', close: '' },
];

const SignGenerator = () => {
  useDocumentTitle('Sign Generator');

  const [historyState, setHistoryState] = useState({
    entries: [{ text: DEFAULT_SIGN_TEXT, selectionStart: 0, selectionEnd: 0 }],
    index: 0,
  });

  const content = historyState.entries[historyState.index].text;
  const canUndo = historyState.index > 0;
  const canRedo = historyState.index < historyState.entries.length - 1;

  const [selectedColor, setSelectedColor] = useState('#22c55e');
  const [highlightColor, setHighlightColor] = useState('#facc15');
  const [highlightOpacity, setHighlightOpacity] = useState('66');
  const [compactColors, setCompactColors] = useState(true);

  const [showGradientPanel, setShowGradientPanel] = useState(false);
  const [gradientText, setGradientText] = useState('WELCOME');
  const [gradientStart, setGradientStart] = useState('#22c55e');
  const [gradientEnd, setGradientEnd] = useState('#40ffb7');

  const [showCheatSheet, setShowCheatSheet] = useState(false);
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const textareaRef = useRef(null);
  const lastGradientInsertRef = useRef(0);
  const colorCooldownRef = useRef(false);

  const pushHistory = useCallback((nextText, selectionStart, selectionEnd) => {
    const start = selectionStart ?? nextText.length;
    const end = selectionEnd ?? start;
    setHistoryState((prev) => {
      const current = prev.entries[prev.index];
      if (current && current.text === nextText) return prev;
      const sliced = prev.entries.slice(0, prev.index + 1);
      const updated = [
        ...sliced,
        { text: nextText, selectionStart: start, selectionEnd: end },
      ].slice(-100);
      return { entries: updated, index: updated.length - 1 };
    });
  }, []);

  const handleUndo = useCallback(() => {
    setHistoryState((prev) => {
      if (prev.index <= 0) return prev;
      const nextIndex = prev.index - 1;
      const entry = prev.entries[nextIndex];
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          textareaRef.current.setSelectionRange(entry.selectionStart, entry.selectionEnd);
        }
      });
      return { ...prev, index: nextIndex };
    });
  }, []);

  const handleRedo = useCallback(() => {
    setHistoryState((prev) => {
      if (prev.index >= prev.entries.length - 1) return prev;
      const nextIndex = prev.index + 1;
      const entry = prev.entries[nextIndex];
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          textareaRef.current.setSelectionRange(entry.selectionStart, entry.selectionEnd);
        }
      });
      return { ...prev, index: nextIndex };
    });
  }, []);

  const handleTextareaKeyDown = (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === 'z' && !e.shiftKey) {
      e.preventDefault();
      handleUndo();
    } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
      e.preventDefault();
      handleRedo();
    }
  };

  const flashStatus = (msg) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? '' : prev));
    }, 2500);
  };

  const getInsertRange = () => {
    const el = textareaRef.current;
    if (!el) return { start: content.length, end: content.length };
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    if (start === 0 && end === 0 && content.length > 0 && document.activeElement !== el) {
      return { start: content.length, end: content.length };
    }
    return { start, end };
  };

  const focusEndOfTextarea = (length) => {
    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(length, length);
      }
    });
  };

  const applyWrap = (openTag, closeTag = '', placeholder = 'Text') => {
    const { start, end } = getInsertRange();
    const result = wrapSelection(content, start, end, openTag, closeTag, placeholder);
    const endPos = result.text.length;
    pushHistory(result.text, endPos, endPos);
    focusEndOfTextarea(endPos);
  };

  const handleApplyColorTag = (hex, named) => {
    setSelectedColor(hex);
    if (colorCooldownRef.current) return;
    colorCooldownRef.current = true;
    setTimeout(() => {
      colorCooldownRef.current = false;
    }, 250);

    if (!compactColors && named) {
      applyWrap(`<color=${named}>`, '</color>');
    } else if (compactColors) {
      applyWrap(`<${hex}>`, '</color>');
    } else {
      applyWrap(`<color=${hex}>`, '</color>');
    }
  };

  const applyHighlightTag = () => {
    applyWrap(`<mark=${highlightColor}${highlightOpacity}>`, '</mark>');
  };

  const handleInsertGradient = () => {
    if (!gradientText.trim()) return;
    const now = Date.now();
    if (now - lastGradientInsertRef.current < 250) return;
    lastGradientInsertRef.current = now;

    const generated = generateGradientText(gradientText, gradientStart, gradientEnd, compactColors);
    let endPos = 0;

    setHistoryState((prev) => {
      const currentText = prev.entries[prev.index].text;
      const nextText = currentText + generated;
      endPos = nextText.length;
      const sliced = prev.entries.slice(0, prev.index + 1);
      const updated = [
        ...sliced,
        { text: nextText, selectionStart: endPos, selectionEnd: endPos },
      ].slice(-100);
      return { entries: updated, index: updated.length - 1 };
    });

    requestAnimationFrame(() => {
      if (textareaRef.current) {
        const finalLen = textareaRef.current.value.length;
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(finalLen, finalLen);
      }
    });
    flashStatus('Gradient inserted!');
  };

  const handleOptimize = () => {
    const optimized = optimizeRichText(content);
    const saved = content.length - optimized.length;
    if (saved > 0) {
      pushHistory(optimized);
      flashStatus(`Saved ${saved} character${saved === 1 ? '' : 's'}!`);
    } else {
      flashStatus('Already optimized!');
    }
  };

  const handleClear = () => {
    if (content.length > 0) {
      pushHistory('');
    }
  };

  const handleCopy = async () => {
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      flashStatus('Clipboard copy blocked by browser.');
    }
  };

  const charCount = content.length;
  const plainTextLength = useMemo(() => stripRichTextTags(content).length, [content]);
  const tagOverhead = Math.max(0, charCount - plainTextLength);
  const charPercent = Math.min(100, Math.round((charCount / SIGN_CHAR_LIMIT) * 100));
  const isOverLimit = charCount > SIGN_CHAR_LIMIT;
  const isNearLimit = charCount >= 165 && !isOverLimit;

  const gradientPreviewOutput = useMemo(
    () => generateGradientText(gradientText, gradientStart, gradientEnd, compactColors),
    [gradientText, gradientStart, gradientEnd, compactColors]
  );

  const toolbarBtnClass =
    'inline-flex items-center justify-center px-2.5 py-1.5 text-sm font-medium rounded-md border border-border bg-white dark:bg-[#1a1a20] text-gray-700 dark:text-[#fafafa] hover:border-green-500 hover:text-green-600 dark:hover:text-green-400 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';

  return (
    <div className="bg-white dark:bg-[#09090b] py-8 transition-colors duration-200">
      <div className="max-w-6xl mx-auto px-4">
        <PageHeader
          title="Unturned Sign Generator"
          subtitle="Design formatted Unturned signs with live preview, colors, gradients, and character limit tracking."
          className="mb-8"
        />

        {/* Main 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Live Sign Preview */}
          <div className="lg:col-span-6 space-y-4">
            <SignPreview content={content} onCopy={handleCopy} copied={copied} />
          </div>

          {/* Right Column: Formatting Toolbar, Editor, Character Budget & Gradient Builder */}
          <div className="lg:col-span-6 space-y-4">
            <div className="p-4 rounded-xl bg-gray-50 dark:bg-[#131316] border border-border space-y-4">
              {/* Row 1: Style & Alignment Toolbar */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => applyWrap('<b>', '</b>')}
                  className={toolbarBtnClass}
                  title="Bold (<b>)"
                  aria-label="Bold"
                >
                  <FontAwesomeIcon icon={faBold} />
                </button>
                <button
                  type="button"
                  onClick={() => applyWrap('<i>', '</i>')}
                  className={toolbarBtnClass}
                  title="Italic (<i>)"
                  aria-label="Italic"
                >
                  <FontAwesomeIcon icon={faItalic} />
                </button>
                <button
                  type="button"
                  onClick={() => applyWrap('<u>', '</u>')}
                  className={toolbarBtnClass}
                  title="Underline (<u>)"
                  aria-label="Underline"
                >
                  <FontAwesomeIcon icon={faUnderline} />
                </button>
                <button
                  type="button"
                  onClick={() => applyWrap('<s>', '</s>')}
                  className={toolbarBtnClass}
                  title="Strikethrough (<s>)"
                  aria-label="Strikethrough"
                >
                  <FontAwesomeIcon icon={faStrikethrough} />
                </button>
                <button
                  type="button"
                  onClick={() => applyWrap('<sub>', '</sub>')}
                  className={toolbarBtnClass}
                  title="Subscript (<sub>)"
                  aria-label="Subscript"
                >
                  <FontAwesomeIcon icon={faSubscript} />
                </button>
                <button
                  type="button"
                  onClick={() => applyWrap('<sup>', '</sup>')}
                  className={toolbarBtnClass}
                  title="Superscript (<sup>)"
                  aria-label="Superscript"
                >
                  <FontAwesomeIcon icon={faSuperscript} />
                </button>

                <span className="h-5 w-px bg-border mx-1" aria-hidden="true" />

                <button
                  type="button"
                  onClick={() => applyWrap('<align=left>', '</align>')}
                  className={toolbarBtnClass}
                  title="Align Left"
                  aria-label="Align Left"
                >
                  <FontAwesomeIcon icon={faAlignLeft} />
                </button>
                <button
                  type="button"
                  onClick={() => applyWrap('<align=center>', '</align>')}
                  className={toolbarBtnClass}
                  title="Align Center"
                  aria-label="Align Center"
                >
                  <FontAwesomeIcon icon={faAlignCenter} />
                </button>
                <button
                  type="button"
                  onClick={() => applyWrap('<align=right>', '</align>')}
                  className={toolbarBtnClass}
                  title="Align Right"
                  aria-label="Align Right"
                >
                  <FontAwesomeIcon icon={faAlignRight} />
                </button>

                <span className="h-5 w-px bg-border mx-1" aria-hidden="true" />

                <select
                  aria-label="Insert Text Case"
                  defaultValue=""
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val) {
                      applyWrap(`<${val}>`, `</${val}>`);
                      e.target.value = '';
                    }
                  }}
                  className="px-2 py-1.5 text-xs font-medium rounded-md border border-border bg-white dark:bg-[#1a1a20] text-gray-700 dark:text-[#fafafa] cursor-pointer focus:outline-none focus:ring-2 focus:ring-green-500"
                >
                  <option value="" disabled>
                    Case...
                  </option>
                  <option value="allcaps">ALL CAPS</option>
                  <option value="lowercase">lowercase</option>
                  <option value="smallcaps">Small Caps</option>
                </select>

                <div className="ml-auto flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={!canUndo}
                    className={toolbarBtnClass}
                    title="Undo (Ctrl+Z)"
                    aria-label="Undo"
                  >
                    <FontAwesomeIcon icon={faUndo} />
                  </button>
                  <button
                    type="button"
                    onClick={handleRedo}
                    disabled={!canRedo}
                    className={toolbarBtnClass}
                    title="Redo (Ctrl+Y / Ctrl+Shift+Z)"
                    aria-label="Redo"
                  >
                    <FontAwesomeIcon icon={faRedo} />
                  </button>
                </div>
              </div>

              {/* Row 2: Color Swatches & Custom Picker */}
              <div className="pt-3 border-t border-border space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-[#a1a1aa] inline-flex items-center gap-1.5">
                    <FontAwesomeIcon icon={faPalette} className="text-green-500" />
                    Text Color
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs text-gray-600 dark:text-[#a1a1aa] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={compactColors}
                      onChange={(e) => setCompactColors(e.target.checked)}
                      className="accent-green-500 rounded cursor-pointer"
                    />
                    Compact tags (<code className="font-mono text-[11px]">&lt;#HEX&gt;</code> saves 6 chars)
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {COLOR_SWATCHES.map((swatch) => (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => handleApplyColorTag(swatch.hex, swatch.named)}
                      title={`Apply ${swatch.name} (${swatch.hex})`}
                      aria-label={`Apply color ${swatch.name}`}
                      className="w-7 h-7 rounded-md border border-black/25 dark:border-white/20 hover:scale-110 transition-transform cursor-pointer shadow-sm"
                      style={{ backgroundColor: swatch.hex }}
                    />
                  ))}

                  <div className="flex items-center gap-1.5 ml-1 pl-2 border-l border-border">
                    <input
                      type="color"
                      aria-label="Custom text color"
                      value={selectedColor}
                      onChange={(e) => setSelectedColor(e.target.value)}
                      className="w-7 h-7 rounded cursor-pointer bg-transparent border-0 p-0"
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyColorTag(selectedColor)}
                      className="px-2.5 py-1 text-xs font-semibold rounded-md border border-border bg-white dark:bg-[#1a1a20] text-gray-700 dark:text-[#fafafa] hover:border-green-500 transition-colors cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                </div>

                {/* Highlight & Extra Controls */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <div className="inline-flex items-center gap-1.5">
                    <input
                      type="color"
                      aria-label="Highlight color"
                      value={highlightColor}
                      onChange={(e) => setHighlightColor(e.target.value)}
                      className="w-6 h-6 rounded cursor-pointer bg-transparent border-0 p-0"
                    />
                    <select
                      aria-label="Highlight opacity"
                      value={highlightOpacity}
                      onChange={(e) => setHighlightOpacity(e.target.value)}
                      className="px-1.5 py-1 text-xs rounded border border-border bg-white dark:bg-[#1a1a20] text-gray-700 dark:text-[#fafafa]"
                    >
                      <option value="33">20% alpha</option>
                      <option value="66">40% alpha</option>
                      <option value="99">60% alpha</option>
                      <option value="CC">80% alpha</option>
                    </select>
                    <button
                      type="button"
                      onClick={applyHighlightTag}
                      className={toolbarBtnClass}
                      title="Highlight selected text (<mark>)"
                    >
                      <FontAwesomeIcon icon={faHighlighter} className="mr-1.5 text-amber-500" />
                      Highlight
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => applyWrap('<alpha=#80>', '', '')}
                    className={toolbarBtnClass}
                    title="Insert 50% opacity tag (<alpha=#80>)"
                  >
                    50% Alpha
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowGradientPanel((prev) => !prev)}
                    aria-expanded={showGradientPanel}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-sm font-medium rounded-md border transition-colors cursor-pointer ${
                      showGradientPanel
                        ? 'border-green-500 bg-green-500/15 text-green-600 dark:text-green-400'
                        : 'border-border bg-white dark:bg-[#1a1a20] text-gray-700 dark:text-[#fafafa] hover:border-green-500'
                    }`}
                  >
                    <FontAwesomeIcon icon={faWandMagicSparkles} className="text-purple-500" />
                    Gradient
                  </button>
                </div>
              </div>

              {/* Collapsible Gradient Generator Panel */}
              {showGradientPanel && (
                <div className="p-3.5 rounded-lg bg-white dark:bg-[#1a1a20] border border-green-500/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-green-600 dark:text-green-400">
                      Gradient Text Builder
                    </span>
                    <span className="text-xs text-gray-500 dark:text-[#a1a1aa]">
                      Cost: {gradientPreviewOutput.length} chars
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {GRADIENT_PRESETS.map((gp) => (
                      <button
                        key={gp.name}
                        type="button"
                        onClick={() => {
                          setGradientStart(gp.start);
                          setGradientEnd(gp.end);
                        }}
                        className="px-2 py-1 text-xs font-semibold rounded border border-border text-white shadow-sm cursor-pointer"
                        style={{
                          background: `linear-gradient(90deg, ${gp.start}, ${gp.end})`,
                          textShadow: '0 1px 2px rgba(0,0,0,0.75)',
                        }}
                      >
                        {gp.name}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={gradientText}
                      onChange={(e) => setGradientText(e.target.value)}
                      placeholder="Gradient text..."
                      aria-label="Gradient text"
                      className="flex-1 min-w-[140px] px-3 py-1.5 text-sm rounded-md border border-border bg-gray-50 dark:bg-[#131316] text-gray-900 dark:text-[#fafafa] focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        aria-label="Gradient start color"
                        value={gradientStart}
                        onChange={(e) => setGradientStart(e.target.value)}
                        className="w-7 h-7 rounded cursor-pointer bg-transparent border-0 p-0"
                      />
                      <span className="text-xs text-gray-500">→</span>
                      <input
                        type="color"
                        aria-label="Gradient end color"
                        value={gradientEnd}
                        onChange={(e) => setGradientEnd(e.target.value)}
                        className="w-7 h-7 rounded cursor-pointer bg-transparent border-0 p-0"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleInsertGradient}
                      disabled={!gradientText.trim()}
                      className="px-3 py-1.5 text-xs font-semibold rounded-md bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white transition-colors cursor-pointer"
                    >
                      Insert
                    </button>
                  </div>
                </div>
              )}

              {/* Sign Text Editor Textarea */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="sign-editor-textarea"
                    className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-[#a1a1aa]"
                  >
                    Sign Text & Rich Text Tags
                  </label>
                  {statusMessage ? (
                    <span className="text-xs font-medium text-green-600 dark:text-green-400" role="status">
                      {statusMessage}
                    </span>
                  ) : (
                    <span className="text-xs text-gray-500 dark:text-[#a1a1aa]">
                      Select text and click any button above to format
                    </span>
                  )}
                </div>
                <textarea
                  ref={textareaRef}
                  id="sign-editor-textarea"
                  rows={6}
                  value={content}
                  onChange={(e) =>
                    pushHistory(e.target.value, e.target.selectionStart, e.target.selectionEnd)
                  }
                  onKeyDown={handleTextareaKeyDown}
                  placeholder="Type your Unturned sign text here..."
                  className="w-full p-3 font-mono text-sm rounded-lg border border-border bg-white dark:bg-[#1a1a20] text-gray-900 dark:text-[#fafafa] focus:outline-none focus:ring-2 focus:ring-green-500 resize-y"
                />
              </div>

              {/* Character Budget Progress Bar & Utility Buttons */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-3">
                    <span
                      data-testid="char-count"
                      className={`font-semibold ${
                        isOverLimit
                          ? 'text-red-500'
                          : isNearLimit
                          ? 'text-amber-500'
                          : 'text-gray-700 dark:text-[#fafafa]'
                      }`}
                    >
                      {charCount} / {SIGN_CHAR_LIMIT} characters
                    </span>
                    <span className="text-gray-500 dark:text-[#a1a1aa]">
                      ({plainTextLength} visible + {tagOverhead} tag chars)
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleOptimize}
                      disabled={content.length === 0}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-border bg-white dark:bg-[#1a1a20] text-gray-700 dark:text-[#fafafa] hover:border-green-500 hover:text-green-600 dark:hover:text-green-400 transition-colors cursor-pointer disabled:opacity-40"
                      title="Shorten color tags to save characters"
                    >
                      <FontAwesomeIcon icon={faCompress} />
                      Optimize
                    </button>
                    <button
                      type="button"
                      onClick={handleClear}
                      disabled={content.length === 0}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-border bg-white dark:bg-[#1a1a20] text-gray-700 dark:text-[#fafafa] hover:border-red-500 hover:text-red-500 transition-colors cursor-pointer disabled:opacity-40"
                      title="Clear sign text"
                    >
                      <FontAwesomeIcon icon={faTrash} />
                      Clear
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-2 rounded-full bg-gray-200 dark:bg-[#27272a] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${
                      isOverLimit
                        ? 'bg-red-500'
                        : isNearLimit
                        ? 'bg-amber-500'
                        : 'bg-green-500'
                    }`}
                    style={{ width: `${charPercent}%` }}
                  />
                </div>

                {isOverLimit && (
                  <p className="text-xs text-red-500 font-medium" role="alert">
                    Over Unturned&apos;s {SIGN_CHAR_LIMIT}-character sign limit by{' '}
                    {charCount - SIGN_CHAR_LIMIT} characters. Try clicking{' '}
                    <strong>Optimize</strong> or shortening your text so Unturned doesn&apos;t truncate it.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Collapsible Unturned Rich Text Cheat Sheet */}
        <div className="mt-8 rounded-xl bg-gray-50 dark:bg-[#131316] border border-border overflow-hidden">
          <button
            type="button"
            onClick={() => setShowCheatSheet((prev) => !prev)}
            aria-expanded={showCheatSheet}
            className="w-full flex items-center justify-between px-5 py-4 text-left font-semibold text-gray-800 dark:text-[#fafafa] hover:bg-gray-100 dark:hover:bg-[#1a1a20] transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <FontAwesomeIcon icon={faBookOpen} className="text-green-500" />
              Unturned Rich Text Tag Reference (Click any tag to insert)
            </span>
            <FontAwesomeIcon
              icon={showCheatSheet ? faChevronUp : faChevronDown}
              className="text-gray-500"
            />
          </button>

          {showCheatSheet && (
            <div className="px-5 pb-5 pt-2 border-t border-border space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {TAG_REFERENCE.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => applyWrap(item.open, item.close)}
                    className="flex flex-col items-start p-3 rounded-lg border border-border bg-white dark:bg-[#1a1a20] hover:border-green-500 transition-colors text-left cursor-pointer"
                  >
                    <span className="text-xs font-semibold text-gray-800 dark:text-[#fafafa]">
                      {item.label}
                    </span>
                    <code className="mt-1 text-xs font-mono text-green-600 dark:text-green-400 break-all">
                      {item.syntax}
                    </code>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SignGenerator;
