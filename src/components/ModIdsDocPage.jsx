import React from 'react';
import { Link, useParams } from 'react-router-dom';
import DocViewer from './DocViewer';
import { getModIdDoc } from '../config/docsConfig';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const ModIdsDocPage = () => {
  const { modId } = useParams();
  const doc = getModIdDoc(modId);

  useDocumentTitle(doc ? doc.title : 'Mod IDs Not Found');

  if (!doc) {
    const isNumericId = /^\d+$/.test(String(modId || '').trim());

    return (
      <div className="container mx-auto px-4 py-16 transition-colors duration-200">
        <div className="max-w-xl mx-auto bg-white dark:bg-[#131316] p-8 rounded-xl shadow-md dark:border dark:border-[#27272a] text-center">
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-[#fafafa] mb-3">
            Mod IDs Not Found
          </h1>
          <p className="text-gray-600 dark:text-[#a1a1aa] mb-6">
            We couldn&apos;t find a Mod IDs document for{' '}
            <code className="bg-gray-100 dark:bg-[#1a1a20] text-green-600 dark:text-green-400 px-1.5 py-0.5 rounded text-sm font-mono">
              {modId}
            </code>
            .
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/mods"
              className="inline-block bg-green-600 hover:bg-green-700 text-white font-semibold py-2.5 px-5 rounded-lg transition duration-200"
            >
              Back to Workshop Mods
            </Link>
            {isNumericId && (
              <a
                href={`https://steamcommunity.com/sharedfiles/filedetails/?id=${modId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block bg-gray-100 dark:bg-[#1a1a20] hover:bg-gray-200 dark:hover:bg-[#27272a] text-gray-800 dark:text-gray-200 font-semibold py-2.5 px-5 rounded-lg transition duration-200 border border-gray-200 dark:border-[#27272a]"
              >
                Visit Workshop Page
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="container mx-auto px-4 pt-6">
        <div className="max-w-5xl mx-auto">
          <Link
            to="/mods"
            className="inline-flex items-center text-sm font-medium text-green-600 dark:text-green-400 hover:text-green-700 dark:hover:text-green-300 transition-colors"
          >
            &larr; Back to Workshop Mods
          </Link>
        </div>
      </div>
      <DocViewer
        title={doc.title}
        description={doc.description}
        docUrl={doc.docUrl}
        githubUrl={doc.githubUrl}
      />
    </div>
  );
};

export default ModIdsDocPage;
