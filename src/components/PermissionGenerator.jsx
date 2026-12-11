import React, { useState, useMemo } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCopy, faCheck } from '@fortawesome/free-solid-svg-icons';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import PageHeader from './PageHeader';

const PermissionGenerator = () => {
  useDocumentTitle('Permission Generator');
  const [name, setName] = useState('');
  const [prefix, setPrefix] = useState('');
  const [color, setColor] = useState('');
  const [items, setItems] = useState('');
  const [vehicles, setVehicles] = useState('');
  const [groups, setGroups] = useState('');
  const [copied, setCopied] = useState(false);

  const xml = useMemo(() => {
    const itemsArray = items.split(',').map(v => v.trim()).filter(Boolean);
    const vehiclesArray = vehicles.split(',').map(v => v.trim()).filter(Boolean);
    const groupsArray = groups.split(',').map(g => g.trim()).filter(Boolean);

    let xmlContent = `<Group>\n`;

    if (name.length > 0) {
      xmlContent += `  <Id>${name.toLocaleLowerCase()}bypass</Id>\n`;
      xmlContent += `  <DisplayName>${name} Bypass</DisplayName>\n`;
    }

    if (prefix.length > 0) {
      xmlContent += `  <Prefix>${prefix} </Prefix>\n`;
    }

    if (color.length > 0) {
      xmlContent += `  <Color>${color}</Color>\n`;
    }

    if (groupsArray.length > 0) {
      xmlContent += '  <Members>\n';
      groupsArray.forEach(group => {
        xmlContent += `    <Member>${group}</Member>\n`;
      });
      xmlContent += '  </Members>\n';
    }

    xmlContent += '  <Permissions>\n';

    if (itemsArray.length > 0) {
      itemsArray.forEach(variable => {
        xmlContent += `    <Permission Cooldown="0">bypass.${variable}</Permission>\n`;
      });
    }

    if (vehiclesArray.length > 0) {
      vehiclesArray.forEach(variable => {
        xmlContent += `    <Permission Cooldown="0">vehiclebypass.${variable}</Permission>\n`;
      });
    }

    xmlContent += '  </Permissions>\n';
    xmlContent += '</Group>';
    return xmlContent;
  }, [name, prefix, color, items, vehicles, groups]);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(xml).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="relative pb-10 pt-20 overflow-hidden bg-gradient-to-r from-green-400 to-green-500">
      <div className="flex justify-center items-center h-full relative z-10">
        <div className="flex flex-col w-full max-w-6xl px-4 py-8 bg-white dark:bg-[#131316] rounded-lg shadow-lg border border-border transition-colors duration-200">
          <PageHeader
            title="Permission Generator"
            subtitle="Generate Unturned RocketMod bypass group XML permissions."
            className="mb-8"
          />
          <div className="flex flex-wrap -mx-2">
            <div className="w-full md:w-1/2 px-2 mb-4">
              <label className="block text-gray-700 dark:text-[#fafafa] text-sm font-bold mb-2" htmlFor="name">
                Name
              </label>
              <input
                className="shadow appearance-none border border-gray-300 dark:border-[#27272a] rounded w-full py-2 px-3 text-gray-700 dark:text-[#fafafa] bg-white dark:bg-[#1a1a20] leading-tight focus:outline-none focus:shadow-outline"
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Permission Name"
              />
            </div>
            <div className="w-full md:w-1/2 px-2 mb-4">
              <label className="block text-gray-700 dark:text-[#fafafa] text-sm font-bold mb-2" htmlFor="prefix">
                Prefix
              </label>
              <input
                className="shadow appearance-none border border-gray-300 dark:border-[#27272a] rounded w-full py-2 px-3 text-gray-700 dark:text-[#fafafa] bg-white dark:bg-[#1a1a20] leading-tight focus:outline-none focus:shadow-outline"
                id="prefix"
                type="text"
                value={prefix}
                onChange={(e) => setPrefix(e.target.value)}
                placeholder="[My Group]"
              />
            </div>
          </div>
          <div className="flex flex-wrap -mx-2">
            <div className="w-full md:w-1/2 px-2 mb-4">
              <label className="block text-gray-700 dark:text-[#fafafa] text-sm font-bold mb-2" htmlFor="color">
                Color
              </label>
              <input
                className="shadow appearance-none border border-gray-300 dark:border-[#27272a] rounded w-full py-2 px-3 text-gray-700 dark:text-[#fafafa] bg-white dark:bg-[#1a1a20] leading-tight focus:outline-none focus:shadow-outline"
                id="color"
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="#40FFB7"
              />
            </div>
            <div className="w-full md:w-1/2 px-2 mb-4">
              <label className="block text-gray-700 dark:text-[#fafafa] text-sm font-bold mb-2" htmlFor="groups">
                Steam64IDs (comma-separated)
              </label>
              <input
                className="shadow appearance-none border border-gray-300 dark:border-[#27272a] rounded w-full py-2 px-3 text-gray-700 dark:text-[#fafafa] bg-white dark:bg-[#1a1a20] leading-tight focus:outline-none focus:shadow-outline"
                id="groups"
                type="text"
                value={groups}
                onChange={(e) => setGroups(e.target.value)}
                placeholder="76561199145685535, 76561198906738082"
              />
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-gray-700 dark:text-[#fafafa] text-sm font-bold mb-2" htmlFor="items">
              Items IDs (comma-separated)
            </label>
            <input
              className="shadow appearance-none border border-gray-300 dark:border-[#27272a] rounded w-full py-2 px-3 text-gray-700 dark:text-[#fafafa] bg-white dark:bg-[#1a1a20] leading-tight focus:outline-none focus:shadow-outline"
              id="items"
              type="text"
              value={items}
              onChange={(e) => setItems(e.target.value)}
              placeholder="13845, 13192"
            />
          </div>
          <div className="mb-4">
            <label className="block text-gray-700 dark:text-[#fafafa] text-sm font-bold mb-2" htmlFor="vehicles">
              Vehicles IDs (comma-separated)
            </label>
            <input
              className="shadow appearance-none border border-gray-300 dark:border-[#27272a] rounded w-full py-2 px-3 text-gray-700 dark:text-[#fafafa] bg-white dark:bg-[#1a1a20] leading-tight focus:outline-none focus:shadow-outline"
              id="vehicles"
              type="text"
              value={vehicles}
              onChange={(e) => setVehicles(e.target.value)}
              placeholder="13845, 13192"
            />
          </div>
          <div className="mt-4">
            <h2 className="text-2xl font-semibold mb-2 text-gray-800 dark:text-[#fafafa]">Generated XML:</h2>
            <div className="relative">
              <pre className="bg-gray-100 dark:bg-[#1a1a20] border border-border text-gray-800 dark:text-[#fafafa] p-4 rounded-lg overflow-x-auto">
                {xml}
              </pre>
              <button
                type="button"
                aria-label={copied ? 'Copied XML' : 'Copy XML'}
                title={copied ? 'Copied!' : 'Copy XML'}
                className={`absolute top-2.5 right-2.5 inline-flex items-center justify-center w-10 h-10 rounded-lg border shadow-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500 ${
                  copied
                    ? 'bg-green-600 border-green-600 text-white'
                    : 'bg-white dark:bg-[#131316] border-border text-gray-700 dark:text-[#fafafa] hover:border-green-500 hover:text-green-600 dark:hover:text-green-400'
                }`}
                onClick={copyToClipboard}
              >
                <FontAwesomeIcon icon={copied ? faCheck : faCopy} className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PermissionGenerator;