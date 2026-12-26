import React from 'react';

export const BrandMark: React.FC<{ size?: number; className?: string }> = ({ size = 30, className = '' }) => (
  <img
    src="./apple-touch-icon.png"
    alt="Obsidian logo"
    width={size}
    height={size}
    className={`rounded-[10px] object-cover border border-white/15 shrink-0 ${className}`}
    style={{ width: size, height: size }}
  />
);
