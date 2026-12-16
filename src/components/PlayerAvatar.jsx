import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUser } from '@fortawesome/free-solid-svg-icons';

const PlayerAvatar = ({
  src,
  alt,
  sizeClassName = 'w-16 h-16',
  iconClassName = 'text-3xl',
  className = '',
}) => {
  const [failedSrc, setFailedSrc] = useState(null);

  if (!src || failedSrc === src) {
    return (
      <div
        className={`${sizeClassName} rounded-full bg-green-200/70 dark:bg-[#1a1a20] flex items-center justify-center shrink-0 ${className}`.trim()}
      >
        <FontAwesomeIcon icon={faUser} className={`${iconClassName} text-green-500`} aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailedSrc(src)}
      className={`${sizeClassName} rounded-full object-cover border-2 border-green-500 shrink-0 ${className}`.trim()}
      loading="lazy"
    />
  );
};

export default PlayerAvatar;
