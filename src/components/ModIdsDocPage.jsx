import React from 'react';
import { Link, useParams } from 'react-router-dom';
import DocViewer from './DocViewer';
import { getModIdDoc } from '../config/docsConfig';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import PageHeader from './PageHeader';
import Button from './Button';
import { getSteamWorkshopItemUrl } from '../config/siteConfig';

const ModIdsDocPage = () => {
  const { modId } = useParams();
  const doc = getModIdDoc(modId);

  useDocumentTitle(doc ? doc.title : 'Mod IDs Not Found');

  if (!doc) {
    const isNumericId = /^\d+$/.test(String(modId || '').trim());

    return (
      <div className="container mx-auto px-4 py-16 transition-colors duration-200">
        <div className="max-w-xl mx-auto bg-white dark:bg-[#131316] p-8 rounded-xl shadow-md border border-border text-center">
          <PageHeader title="Mod IDs Not Found" className="mb-6">
            We couldn&apos;t find a Mod IDs document for{' '}
            <code className="bg-gray-100 dark:bg-[#1a1a20] text-green-600 dark:text-green-400 px-1.5 py-0.5 rounded text-sm font-mono">
              {modId}
            </code>
            .
          </PageHeader>
          <div className="flex flex-wrap justify-center gap-3">
            <Button to="/mods">
              Back to Workshop Mods
            </Button>
            {isNumericId && (
              <Button href={getSteamWorkshopItemUrl(modId)} external variant="subtle">
                Visit Workshop Page
              </Button>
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
