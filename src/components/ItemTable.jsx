import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faSort,
  faSortUp,
  faSortDown,
  faSearch,
  faTimes,
  faBox,
} from '@fortawesome/free-solid-svg-icons';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { API_URL } from '../config/api';
import PageHeader from './PageHeader';
import Button from './Button';
import CopyButton from './CopyButton';
import { DISCORD_INVITE_URL } from '../config/siteConfig';
import { getBypassPhotoUrls } from '../utils/itemIcons';

const COLUMNS = [
  { header: 'ID', accessor: 'Id' },
  { header: 'Icon', key: 'Icon', sortable: false },
  { header: 'Item Name', accessor: 'ItemName' },
  { header: 'Selling Price (/buy)', accessor: 'Selling' },
  { header: 'Buying Price (/sell)', accessor: 'Buying' },
];

const ItemIcon = ({ id, name }) => {
  const photoUrls = useMemo(() => getBypassPhotoUrls({ type: 'item', id }), [id]);
  const [failedState, setFailedState] = useState({ id: null, index: 0 });
  const currentIndex = failedState.id === id ? failedState.index : 0;
  const photoUrl = photoUrls[currentIndex] || null;

  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={name || `Item #${id}`}
        onError={() =>
          setFailedState((prev) => ({
            id,
            index: (prev.id === id ? prev.index : 0) + 1,
          }))
        }
        loading="lazy"
        decoding="async"
        className="w-12 h-10 object-contain"
      />
    );
  }

  return (
    <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-[#1a1a20] border border-gray-200 dark:border-[#27272a] flex items-center justify-center">
      <FontAwesomeIcon
        icon={faBox}
        className="text-sm text-green-600 dark:text-green-400"
        aria-hidden="true"
      />
    </div>
  );
};

const AVAILABILITY_FILTERS = [
  { id: 'all', label: 'All Items' },
  { id: 'buyable', label: 'Buyable (/buy)' },
  { id: 'sellable', label: 'Sellable (/sell)' },
  { id: 'both', label: 'Buy & Sell' },
];

const parsePrice = (value) => {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const cleaned = String(value).replace(/[^0-9.-]/g, '');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
};

const isAvailablePrice = (value) => {
  const num = parsePrice(value);
  return num !== null && num > 0;
};

const ItemTable = () => {
  useDocumentTitle('Item Shop Prices');
  const [searchParams] = useSearchParams();
  const urlSearch = searchParams.get('search') || '';
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [globalFilter, setGlobalFilter] = useState(urlSearch);
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [sortBy, setSortBy] = useState('Id');
  const [sortOrder, setSortOrder] = useState('asc');
  const [copiedKey, setCopiedKey] = useState(null);
  const copyTimeoutRef = useRef(null);

  if (urlSearch !== prevUrlSearch) {
    setPrevUrlSearch(urlSearch);
    if (urlSearch) {
      setGlobalFilter(urlSearch);
    }
  }

  const loadItems = useCallback(async () => {
    const response = await fetch(`${API_URL}/api/items`);
    if (!response.ok) {
      throw new Error(`Failed to load items (${response.status})`);
    }
    const result = await response.json();
    return Array.isArray(result) ? result : [];
  }, []);

  const handleRetry = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await loadItems();
      setData(items);
    } catch (err) {
      console.error('Error fetching item data:', err);
      setError('Failed to load item shop prices. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [loadItems]);

  useEffect(() => {
    let cancelled = false;

    loadItems()
      .then((items) => {
        if (!cancelled) {
          setData(items);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('Error fetching item data:', err);
          setError('Failed to load item shop prices. Please try again.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [loadItems]);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const handleSort = (accessor) => {
    if (sortBy === accessor) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(accessor);
      setSortOrder('asc');
    }
  };

  const handleCopyCommand = async (key, command) => {
    try {
      await navigator.clipboard.writeText(command);
      setCopiedKey(key);
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1500);
    } catch (err) {
      console.error(`Failed to copy command "${command}":`, err);
    }
  };

  const filterCounts = useMemo(() => {
    let buyable = 0;
    let sellable = 0;
    let both = 0;

    for (const row of data) {
      const canBuy = isAvailablePrice(row.Selling);
      const canSell = isAvailablePrice(row.Buying);
      if (canBuy) buyable += 1;
      if (canSell) sellable += 1;
      if (canBuy && canSell) both += 1;
    }

    return {
      all: data.length,
      buyable,
      sellable,
      both,
    };
  }, [data]);

  const sortedData = useMemo(() => {
    const query = globalFilter.trim().toLowerCase();

    const filtered = data.filter((row) => {
      if (availabilityFilter === 'buyable' && !isAvailablePrice(row.Selling)) {
        return false;
      }
      if (availabilityFilter === 'sellable' && !isAvailablePrice(row.Buying)) {
        return false;
      }
      if (
        availabilityFilter === 'both' &&
        (!isAvailablePrice(row.Selling) || !isAvailablePrice(row.Buying))
      ) {
        return false;
      }

      if (!query) return true;

      return COLUMNS.some(({ accessor }) =>
        accessor && String(row[accessor] ?? '').toLowerCase().includes(query)
      );
    });

    const isPriceColumn = sortBy === 'Selling' || sortBy === 'Buying';

    return [...filtered].sort((a, b) => {
      if (isPriceColumn) {
        const aPrice = parsePrice(a[sortBy]);
        const bPrice = parsePrice(b[sortBy]);
        const aAvailable = aPrice !== null && aPrice > 0;
        const bAvailable = bPrice !== null && bPrice > 0;

        if (aAvailable && !bAvailable) return -1;
        if (!aAvailable && bAvailable) return 1;
        if (!aAvailable && !bAvailable) return 0;

        const cmp = aPrice - bPrice;
        return sortOrder === 'asc' ? cmp : -cmp;
      }

      const aVal = a[sortBy];
      const bVal = b[sortBy];
      if (aVal === bVal) return 0;
      if (aVal == null) return 1;
      if (bVal == null) return -1;
      const cmp =
        typeof aVal === 'number' && typeof bVal === 'number'
          ? aVal - bVal
          : String(aVal).localeCompare(String(bVal), undefined, { numeric: true });
      return sortOrder === 'asc' ? cmp : -cmp;
    });
  }, [data, globalFilter, availabilityFilter, sortBy, sortOrder]);

  const hasActiveFilters = globalFilter.trim() !== '' || availabilityFilter !== 'all';

  const resetFilters = () => {
    setGlobalFilter('');
    setAvailabilityFilter('all');
  };

  return (
    <div className="bg-white dark:bg-[#09090b] py-8 transition-colors duration-200">
      <div className="max-w-6xl mx-auto px-4">
        <PageHeader title="Item Shop Prices">
          Found an issue with the prices? Let us know on our{' '}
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
        {loading ? (
          <p className="text-center py-10 text-gray-600 dark:text-[#a1a1aa]" role="status" aria-busy="true">
            Loading...
          </p>
        ) : error ? (
          <div className="text-center py-10">
            <p className="text-red-500 dark:text-red-400 mb-4">{error}</p>
            <Button onClick={handleRetry}>
              Try Again
            </Button>
          </div>
        ) : (
          <div>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
              <div className="relative w-full md:max-w-sm">
                <FontAwesomeIcon
                  icon={faSearch}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-[#71717a] pointer-events-none"
                />
                <input
                  type="text"
                  value={globalFilter}
                  onChange={(e) => setGlobalFilter(e.target.value)}
                  placeholder="Search by ID, name, or price..."
                  aria-label="Search items"
                  className="w-full pl-9 pr-9 py-2 border border-gray-300 dark:border-[#27272a] rounded-lg bg-white dark:bg-[#1a1a20] text-gray-900 dark:text-[#fafafa] focus:outline-none focus:ring-2 focus:ring-green-500/50"
                />
                {globalFilter && (
                  <button
                    type="button"
                    onClick={() => setGlobalFilter('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-[#71717a] dark:hover:text-[#fafafa] p-1"
                  >
                    <FontAwesomeIcon icon={faTimes} />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter items by availability">
                {AVAILABILITY_FILTERS.map((filter) => {
                  const isActive = availabilityFilter === filter.id;
                  return (
                    <Button
                      key={filter.id}
                      variant={isActive ? 'primary' : 'subtle'}
                      size="sm"
                      onClick={() => setAvailabilityFilter(filter.id)}
                      aria-pressed={isActive}
                      className="gap-1.5"
                    >
                      <span>{filter.label}</span>
                      <span
                        className={`text-xs ${
                          isActive ? 'text-green-100' : 'text-gray-500 dark:text-[#71717a]'
                        }`}
                      >
                        ({filterCounts[filter.id]})
                      </span>
                    </Button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between text-sm text-gray-600 dark:text-[#a1a1aa] mb-3">
              <span>
                Showing <strong className="text-gray-900 dark:text-[#fafafa]">{sortedData.length}</strong> of{' '}
                <strong className="text-gray-900 dark:text-[#fafafa]">{data.length}</strong> items
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-green-600 dark:text-green-400 hover:underline font-medium"
                >
                  Reset filters
                </button>
              )}
            </div>

            <div className="overflow-x-auto border border-border rounded-lg shadow-lg">
              <table className="min-w-full bg-white dark:bg-[#131316] border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-[#27272a] bg-gray-50 dark:bg-[#1a1a20]">
                    {COLUMNS.map((column) =>
                      column.sortable === false ? (
                        <th
                          key={column.key || column.header}
                          className="p-3 text-left text-gray-800 dark:text-[#fafafa] whitespace-nowrap"
                        >
                          {column.header}
                        </th>
                      ) : (
                        <th
                          key={column.accessor}
                          onClick={() => handleSort(column.accessor)}
                          aria-sort={
                            sortBy === column.accessor
                              ? sortOrder === 'asc'
                                ? 'ascending'
                                : 'descending'
                              : 'none'
                          }
                          className="p-3 text-left cursor-pointer select-none text-gray-800 dark:text-[#fafafa] whitespace-nowrap"
                        >
                          {column.header}
                          <span className="ml-1.5 inline-block">
                            {sortBy === column.accessor ? (
                              <FontAwesomeIcon
                                icon={sortOrder === 'desc' ? faSortDown : faSortUp}
                                className="text-green-600"
                              />
                            ) : (
                              <FontAwesomeIcon icon={faSort} className="opacity-35" />
                            )}
                          </span>
                        </th>
                      )
                    )}
                    <th className="p-3 text-left text-gray-800 dark:text-[#fafafa] whitespace-nowrap">
                      Quick Copy
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedData.length === 0 ? (
                    <tr>
                      <td
                        colSpan={COLUMNS.length + 1}
                        className="p-8 text-center text-gray-600 dark:text-[#a1a1aa]"
                      >
                        No items match your current search or filter.
                      </td>
                    </tr>
                  ) : (
                    sortedData.map((row, idx) => {
                      const canBuy = isAvailablePrice(row.Selling);
                      const canSell = isAvailablePrice(row.Buying);
                      const rowId = row.Id ?? idx;
                      const buyKey = `buy-${rowId}`;
                      const sellKey = `sell-${rowId}`;
                      const buyCommand = `/buy ${row.Id}`;
                      const sellCommand = `/sell ${row.Id}`;

                      return (
                        <tr
                          key={rowId}
                          className="border-b border-gray-200 dark:border-[#27272a] last:border-b-0 hover:bg-gray-50 dark:hover:bg-[#1a1a20]/60 transition-colors"
                        >
                          <td className="p-3 font-mono text-sm text-gray-700 dark:text-[#d4d4d8]">
                            {row.Id}
                          </td>
                          <td className="p-3">
                            <ItemIcon id={row.Id} name={row.ItemName} />
                          </td>
                          <td className="p-3 text-gray-900 dark:text-[#fafafa] font-medium">
                            {row.ItemName}
                          </td>
                          <td
                            className={`p-3 ${
                              canBuy
                                ? 'text-gray-800 dark:text-[#fafafa]'
                                : 'text-gray-400 dark:text-[#71717a]'
                            }`}
                          >
                            {row.Selling ?? '—'}
                          </td>
                          <td
                            className={`p-3 ${
                              canSell
                                ? 'text-gray-800 dark:text-[#fafafa]'
                                : 'text-gray-400 dark:text-[#71717a]'
                            }`}
                          >
                            {row.Buying ?? '—'}
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              {canBuy && (
                                <CopyButton
                                  size="xs"
                                  label={buyCommand}
                                  copied={copiedKey === buyKey}
                                  onClick={() => handleCopyCommand(buyKey, buyCommand)}
                                  title={`Copy "${buyCommand}"`}
                                />
                              )}
                              {canSell && (
                                <CopyButton
                                  size="xs"
                                  label={sellCommand}
                                  variant="subtle"
                                  copied={copiedKey === sellKey}
                                  onClick={() => handleCopyCommand(sellKey, sellCommand)}
                                  title={`Copy "${sellCommand}"`}
                                />
                              )}
                              {!canBuy && !canSell && (
                                <span className="text-xs text-gray-400 dark:text-[#71717a]">—</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ItemTable;
