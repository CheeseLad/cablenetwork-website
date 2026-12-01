import React, { useState, useEffect, useMemo } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSort, faSortUp, faSortDown } from '@fortawesome/free-solid-svg-icons';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { API_URL } from '../config/api';

const COLUMNS = [
  { header: 'ID', accessor: 'Id' },
  { header: 'Item Name', accessor: 'ItemName' },
  { header: 'Selling Price', accessor: 'Selling' },
  { header: 'Buying Price', accessor: 'Buying' },
];

const GlobalFilter = ({ globalFilter, setGlobalFilter }) => {
  return (
    <input
      value={globalFilter || ''}
      onChange={(e) => setGlobalFilter(e.target.value)}
      placeholder="Search items..."
      className="mb-4 p-2 border border-gray-300 dark:border-[#27272a] rounded bg-white dark:bg-[#1a1a20] text-gray-900 dark:text-[#fafafa] focus:outline-none"
    />
  );
};

const ItemTable = () => {
  useDocumentTitle('Item Shop Prices');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [globalFilter, setGlobalFilter] = useState('');
  const [sortBy, setSortBy] = useState('Id');
  const [sortOrder, setSortOrder] = useState('asc');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(
          `${API_URL}/api/items?sortBy=${sortBy}&sortOrder=${sortOrder}&search=${globalFilter}`
        );
        const result = await response.json();
        setData(Array.isArray(result) ? result : []);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching item data:', error);
        setLoading(false);
      }
    };

    fetchData();
  }, [sortBy, sortOrder, globalFilter]);

  const handleSort = (accessor) => {
    if (sortBy === accessor) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(accessor);
      setSortOrder('asc');
    }
  };

  const sortedData = useMemo(() => {
    return [...data].sort((a, b) => {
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
  }, [data, sortBy, sortOrder]);

  if (loading) {
    return <div className="text-center py-10 text-gray-800 dark:text-[#fafafa]">Loading...</div>;
  }

  return (
    <div className="bg-white dark:bg-[#09090b] py-10 transition-colors duration-200">
      <div className="max-w-6xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-[#fafafa] mb-8 text-center">Item Shop Prices</h1>
        <div className="overflow-x-auto">
          <GlobalFilter globalFilter={globalFilter} setGlobalFilter={setGlobalFilter} />
          <div className="border border-gray-300 dark:border-[#27272a] rounded-lg shadow-lg">
            <table className="min-w-full bg-white dark:bg-[#131316] border border-gray-200 dark:border-[#27272a]">
              <thead>
                <tr className="border-b border-gray-200 dark:border-[#27272a] dark:bg-[#1a1a20]">
                  {COLUMNS.map((column) => (
                    <th
                      key={column.accessor}
                      onClick={() => handleSort(column.accessor)}
                      className="p-2 text-left cursor-pointer text-gray-800 dark:text-[#fafafa]"
                    >
                      {column.header}
                      <span className="ml-1.5 inline-block">
                        {sortBy === column.accessor ? (
                          <FontAwesomeIcon
                            icon={sortOrder === 'desc' ? faSortDown : faSortUp}
                            className="text-green-600 dark:text-green-400"
                          />
                        ) : (
                          <FontAwesomeIcon icon={faSort} className="opacity-35" />
                        )}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sortedData.map((row, idx) => (
                  <tr
                    key={row.Id ?? idx}
                    className="border-b border-gray-200 dark:border-[#27272a] dark:hover:bg-[#1a1a20]/60"
                  >
                    {COLUMNS.map((column) => (
                      <td key={column.accessor} className="p-2 text-gray-800 dark:text-[#fafafa]">
                        {row[column.accessor]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ItemTable;
