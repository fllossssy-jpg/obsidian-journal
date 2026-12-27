import React from 'react';

export const BrandMark: React.FC<{ size?: number; className?: string }> = ({ size = 30, className = '' }) => (
  <img
    src="./kuro-icon-180.png"
    alt="Kuro logo"
    width={size}
    height={size}
    className={`rounded-[9px] object-cover border border-black/10 dark:border-white/15 shrink-0 ${className}`}
    style={{ width: size, height: size }}
  />
);
