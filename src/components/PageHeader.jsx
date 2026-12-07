import React from 'react';

const PageHeader = ({ title, subtitle, children, className = 'mb-12' }) => {
  const content = subtitle ?? children;

  return (
    <div className={`text-center ${className}`.trim()}>
      <h1 className="text-4xl font-bold text-green-500 mb-2">{title}</h1>
      {content && (
        <p className="text-xl text-gray-600 dark:text-[#a1a1aa]">{content}</p>
      )}
    </div>
  );
};

export default PageHeader;
