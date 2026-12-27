import React from 'react';

export const BrandMark: React.FC<{ size?: number; className?: string }> = ({ size = 32, className = '' }) => (
  <img
    src="./kuro-sun-180.png"
    alt="Kuro logo"
    width={size}
    height={size}
    className={`rounded-full object-cover border border-white/15 shrink-0 ${className}`}
    style={{ width: size, height: size }}
  />
);
