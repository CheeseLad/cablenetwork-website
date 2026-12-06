import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSpinner, faCircleExclamation, faArrowUp } from '@fortawesome/free-solid-svg-icons';
import { faGithub } from '@fortawesome/free-brands-svg-icons';
import { loadMarkdownDoc } from '../utils/markdownDocs';
import { rehypeHeadingSlugs, findElementByHash } from '../utils/markdownAnchors';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const DocViewer = ({
  docUrl,
  githubUrl,
  title,
  description,
  externalUrl,
  className = ''
}) => {
  useDocumentTitle(title);
  const location = useLocation();
  const contentRef = useRef(null);
  const [markdown, setMarkdown] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const fetchDoc = useCallback(
    async (force = false) => {
      if (!docUrl) return;
      setLoading(true);
      setError(null);
      try {
        const md = await loadMarkdownDoc(docUrl, force);
        setMarkdown(md);
        setLastUpdated(new Date());
      } catch (err) {
        console.error('Error loading markdown document:', err);
        setError(
          err.response?.status
            ? `Failed to load document (${err.response.status}: ${err.response.statusText})`
            : err.message || 'Unable to fetch document from GitHub.'
        );
      } finally {
        setLoading(false);
      }
    },
    [docUrl]
  );

  useEffect(() => {
    fetchDoc(false);
  }, [fetchDoc]);

  // Direct URL to view source on GitHub or external location
  const viewUrl =
    externalUrl ||
    githubUrl ||
    (docUrl?.includes('raw.githubusercontent.com')
      ? docUrl.replace('raw.githubusercontent.com', 'github.com').replace('/main/', '/blob/main/')
      : docUrl);

  // Filter markdown lines if user enters a search query
  const displayedMarkdown = useMemo(() => {
    if (!searchQuery.trim() || !markdown) return markdown;
    const query = searchQuery.toLowerCase();

    const lines = markdown.split('\n');
    const filteredLines = [];
    let inTable = false;
    let tableHeader = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Detect table boundary
      if (line.trim().startsWith('|')) {
        if (!inTable) {
          inTable = true;
          tableHeader = [line];
          if (lines[i + 1] && lines[i + 1].includes('---')) {
            tableHeader.push(lines[i + 1]);
            i++;
          }
          filteredLines.push(...tableHeader);
          continue;
        }

        // Table body row
        if (line.toLowerCase().includes(query)) {
          filteredLines.push(line);
        }
        continue;
      } else {
        inTable = false;
      }

      // Normal text / headings
      if (
        line.startsWith('#') ||
        line.toLowerCase().includes(query) ||
        (lines[i + 1] && lines[i + 1].toLowerCase().includes(query)) ||
        (lines[i - 1] && lines[i - 1].toLowerCase().includes(query))
      ) {
        filteredLines.push(line);
      }
    }

    return filteredLines.length > 0
      ? filteredLines.join('\n')
      : `_No matching content found for "${searchQuery}". Try a different keyword._`;
  }, [markdown, searchQuery]);

  const scrollToSection = useCallback((hash, behavior = 'smooth') => {
    if (!hash) return false;
    const root = contentRef.current || document;
    const targetElement = findElementByHash(hash, root) || findElementByHash(hash, document);
    if (!targetElement) return false;

    if (typeof targetElement.scrollIntoView === 'function') {
      targetElement.scrollIntoView({ behavior, block: 'start' });
    }
    return true;
  }, []);

  const handleHashLinkClick = useCallback(
    (event, href) => {
      event.preventDefault();
      const targetUrl = `${window.location.pathname}${window.location.search}${href}`;
      if (window.location.hash !== href) {
        window.history.pushState(null, '', targetUrl);
      }
      scrollToSection(href, 'smooth');
    },
    [scrollToSection]
  );

  // Scroll to URL hash once the markdown document finishes loading or when the hash changes
  useEffect(() => {
    if (loading || error || !displayedMarkdown) return;
    const currentHash = location.hash || window.location.hash;
    if (!currentHash) return;

    const frameId = window.requestAnimationFrame(() => {
      scrollToSection(currentHash, 'smooth');
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [loading, error, displayedMarkdown, location.hash, scrollToSection]);

  useEffect(() => {
    const onHashChange = () => {
      if (loading || error) return;
      scrollToSection(window.location.hash, 'smooth');
    };

    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [loading, error, scrollToSection]);

  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 300);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const renderHeading = (Tag, baseClassName) => ({ node, id, children, ...props }) => (
    <Tag id={id} className={`group scroll-mt-6 ${baseClassName}`} {...props}>
      {children}
      {id && (
        <a
          href={`#${id}`}
          onClick={(event) => handleHashLinkClick(event, `#${id}`)}
          aria-label="Link to this section"
          className="ml-2 text-green-600 dark:text-green-400 opacity-0 group-hover:opacity-100 focus:opacity-100 no-underline transition-opacity select-none"
        >
          #
        </a>
      )}
    </Tag>
  );

  return (
    <div className={`container mx-auto px-4 py-6 transition-colors duration-200 ${className}`}>
      <div className="max-w-5xl mx-auto">
        {/* Content Card */}
        <div className="bg-white dark:bg-[#131316] p-6 sm:p-10 rounded-xl shadow-md dark:border dark:border-[#27272a]">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center text-center">
              <FontAwesomeIcon icon={faSpinner} spin className="w-10 h-10 text-green-500 mb-4" />
              <p className="text-gray-600 dark:text-gray-300 font-medium text-lg">
                Loading document...
              </p>
            </div>
          ) : error ? (
            <div className="py-12 flex flex-col items-center justify-center text-center max-w-md mx-auto">
              <FontAwesomeIcon icon={faCircleExclamation} className="w-12 h-12 text-red-500 mb-3" />
              <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-6">
                Failed to load document
              </h3>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => fetchDoc(true)}
                  className="inline-block bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700 cursor-pointer"
                >
                  Try Again
                </button>
              </div>
            </div>
          ) : (
            <div
              ref={contentRef}
              className="prose dark:prose-invert lg:prose-lg max-w-none prose-code:before:content-none prose-code:after:content-none"
            >
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeHeadingSlugs]}
                components={{
                  // Enhance headings with anchor IDs and hover links
                  h1: renderHeading(
                    'h1',
                    'text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-[#fafafa] border-b border-gray-200 dark:border-neutral-800 pb-3 mt-8 mb-4 first:mt-0'
                  ),
                  h2: renderHeading(
                    'h2',
                    'text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100 mt-8 mb-3 border-b border-gray-100 dark:border-neutral-800/60 pb-2'
                  ),
                  h3: renderHeading(
                    'h3',
                    'text-lg sm:text-xl font-bold text-gray-800 dark:text-gray-200 mt-6 mb-2'
                  ),
                  h4: renderHeading(
                    'h4',
                    'text-base sm:text-lg font-bold text-gray-800 dark:text-gray-200 mt-4 mb-2'
                  ),
                  h5: renderHeading(
                    'h5',
                    'text-sm sm:text-base font-bold text-gray-800 dark:text-gray-200 mt-3 mb-1'
                  ),
                  h6: renderHeading(
                    'h6',
                    'text-xs sm:text-sm font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mt-3 mb-1'
                  ),
                  p: ({ node, ...props }) => (
                    <p
                      className="text-gray-700 dark:text-gray-300 leading-relaxed my-3"
                      {...props}
                    />
                  ),
                  strong: ({ node, ...props }) => (
                    <strong className="font-semibold text-gray-900 dark:text-gray-100" {...props} />
                  ),
                  em: ({ node, ...props }) => (
                    <em className="italic text-gray-800 dark:text-gray-200" {...props} />
                  ),
                  del: ({ node, ...props }) => (
                    <del className="line-through text-gray-500 dark:text-gray-400" {...props} />
                  ),
                  blockquote: ({ node, ...props }) => (
                    <blockquote
                      className="border-l-4 border-green-500 pl-4 py-1.5 my-4 italic text-gray-700 dark:text-gray-300 bg-gray-50/70 dark:bg-[#1a1a20]/40 rounded-r"
                      {...props}
                    />
                  ),
                  // Styled links (in-page anchors, internal routes, and external links)
                  a: ({ node, href = '', children, ...props }) => {
                    const linkClasses =
                      'text-green-600 dark:text-green-400 hover:text-green-700 dark:hover:text-green-300 underline font-medium break-words';

                    if (href.startsWith('#')) {
                      return (
                        <a
                          href={href}
                          onClick={(event) => handleHashLinkClick(event, href)}
                          className={linkClasses}
                          {...props}
                        >
                          {children}
                        </a>
                      );
                    }

                    if (href.startsWith('/') && !href.startsWith('//')) {
                      return (
                        <Link to={href} className={linkClasses} {...props}>
                          {children}
                        </Link>
                      );
                    }

                    return (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={linkClasses}
                        {...props}
                      >
                        {children}
                      </a>
                    );
                  },
                  // Responsive styled tables with generous header padding
                  table: ({ node, ...props }) => (
                    <div className="not-prose overflow-x-auto my-6 border border-gray-200 dark:border-[#27272a] rounded-xl shadow-sm">
                      <table
                        className="min-w-full divide-y divide-gray-200 dark:divide-[#27272a] text-left text-sm"
                        {...props}
                      />
                    </div>
                  ),
                  thead: ({ node, ...props }) => (
                    <thead
                      className="bg-gray-100/90 dark:bg-[#1a1a20] text-gray-900 dark:text-gray-100 font-semibold border-b border-gray-200 dark:border-[#27272a]"
                      {...props}
                    />
                  ),
                  th: ({ node, ...props }) => (
                    <th
                      className="px-6 py-4 text-left text-xs sm:text-sm font-bold uppercase tracking-wider text-gray-800 dark:text-gray-200"
                      {...props}
                    />
                  ),
                  tbody: ({ node, ...props }) => (
                    <tbody
                      className="divide-y divide-gray-200 dark:divide-[#27272a] bg-white dark:bg-[#131316]"
                      {...props}
                    />
                  ),
                  tr: ({ node, ...props }) => (
                    <tr
                      className="hover:bg-gray-50/80 dark:hover:bg-[#1a1a20]/60 transition-colors"
                      {...props}
                    />
                  ),
                  td: ({ node, ...props }) => (
                    <td
                      className="px-6 py-4 text-gray-700 dark:text-gray-300 align-top leading-relaxed text-sm"
                      {...props}
                    />
                  ),
                  ul: ({ node, ...props }) => (
                    <ul className="list-disc pl-5 my-3 space-y-1.5 text-gray-700 dark:text-gray-300" {...props} />
                  ),
                  ol: ({ node, ...props }) => (
                    <ol className="list-decimal pl-5 my-3 space-y-1.5 text-gray-700 dark:text-gray-300" {...props} />
                  ),
                  li: ({ node, ...props }) => <li className="pl-1" {...props} />,
                  input: ({ node, ...props }) => (
                    <input className="mr-2 rounded text-green-600 focus:ring-green-500 align-middle" {...props} />
                  ),
                  hr: ({ node, ...props }) => (
                    <hr className="my-6 border-gray-200 dark:border-[#27272a]" {...props} />
                  ),
                  pre: ({ node, ...props }) => (
                    <pre
                      className="bg-gray-100 dark:bg-[#1a1a20] p-4 rounded-lg overflow-x-auto my-4 text-sm font-mono border border-gray-200 dark:border-[#27272a] text-gray-800 dark:text-gray-200 [&>code]:bg-transparent [&>code]:p-0 [&>code]:text-inherit [&>code]:before:content-none [&>code]:after:content-none [&>code]:before:hidden [&>code]:after:hidden"
                      {...props}
                    />
                  ),
                  code: ({ node, className, children, ...props }) => {
                    const stripBackticks = text => {
                      if (typeof text !== 'string') return text;
                      return text.replace(/^`+|`+$/g, '');
                    };

                    const processedChildren = React.Children.map(children, child =>
                      typeof child === 'string' ? stripBackticks(child) : child
                    );

                    return (
                      <code
                        className={
                          className
                            ? `${className} before:content-none after:content-none before:hidden after:hidden`
                            : "bg-gray-100 dark:bg-[#1a1a20] text-green-600 dark:text-green-400 px-1.5 py-0.5 rounded text-sm font-mono before:content-none after:content-none before:hidden after:hidden"
                        }
                        {...props}
                      >
                        {processedChildren}
                      </code>
                    );
                  },
                  img: ({ node, alt, src, ...props }) => (
                    <img
                      src={src}
                      alt={alt || ''}
                      className="rounded-lg shadow-md max-w-full h-auto my-4 border border-gray-200 dark:border-[#27272a]"
                      loading="lazy"
                      {...props}
                    />
                  )
                }}
              >
                {displayedMarkdown}
              </ReactMarkdown>
            </div>
          )}
        </div>
      </div>

      {showBackToTop && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Back to top"
          title="Back to top"
          className="fixed bottom-6 right-6 z-40 inline-flex items-center justify-center w-11 h-11 rounded-full bg-green-600 hover:bg-green-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#09090b] cursor-pointer"
        >
          <FontAwesomeIcon icon={faArrowUp} className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

export default DocViewer;

