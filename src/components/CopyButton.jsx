import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCopy, faCheck } from '@fortawesome/free-solid-svg-icons';
import Button from './Button';

const CopyButton = ({
  label = 'Copy',
  copied = false,
  copiedLabel = 'Copied!',
  variant = 'primary',
  size = 'md',
  mono = true,
  className = '',
  ...props
}) => {
  return (
    <Button
      size={size}
      variant={copied ? 'primary' : variant}
      className={`gap-1.5 ${mono ? 'font-mono' : ''} ${className}`.trim()}
      {...props}
    >
      <FontAwesomeIcon
        icon={copied ? faCheck : faCopy}
        className={size === 'xs' ? 'text-[11px]' : 'text-sm'}
      />
      <span>{copied ? copiedLabel : label}</span>
    </Button>
  );
};

export default CopyButton;
