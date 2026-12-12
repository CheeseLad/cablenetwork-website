import React from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import DocViewer from './DocViewer';
import { getModIdDoc } from '../config/docsConfig';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import PageHeader from './PageHeader';
import Button from './Button';
import { getSteamWorkshopItemUrl } from '../config/siteConfig';

const ModIdsDocPage = () => {
  const { modId } = useParams();
  const location = useLocation();
  const doc = getModIdDoc(modId);

  const cameFromModIdsList = (() => {
    const stateFrom = location.state?.from;
    if (typeof stateFrom === 'string') {
      return stateFrom.replace(/\/+$/, '') === '/mod-ids-list';
    }
    if (typeof document !== 'undefined' && document.referrer) {
      try {
        const refUrl = new URL(document.referrer);
        if (refUrl.origin === window.location.origin) {
          return refUrl.pathname.replace(/\/+$/, '') === '/mod-ids-list';
        }
      } catch {
        // ignore invalid referrer
      }
    }
    return false;
  })();

  const backTo = cameFromModIdsList ? '/mod-ids-list' : '/mods';
  const backLabel = cameFromModIdsList ? 'Back to Mod IDs List' : 'Back to Workshop Mods';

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
            <Button to={backTo}>
              {backLabel}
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
            to={backTo}
            className="inline-flex items-center gap-2 text-sm font-medium text-green-600 dark:text-green-400 hover:text-green-700 dark:hover:text-green-300 transition-colors"
          >
            <FontAwesomeIcon icon={faArrowLeft} className="w-3.5 h-3.5" aria-hidden="true" />
            {backLabel}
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
