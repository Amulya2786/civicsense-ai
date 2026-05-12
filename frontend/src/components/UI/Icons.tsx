import React from 'react';

interface IconProps {
  size?: number;
  color?: string;
}

export const GarbageIcon: React.FC<IconProps> = ({ size = 32, color = '#F59E0B' }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M8 4h16M10 4V2h12v2M6 8h20v18c0 1.1-.9 2-2 2H8c-1.1 0-2-.9-2-2V8zm3 4v10m4-10v10m4-10v10"
      stroke={color}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const PotholeIcon: React.FC<IconProps> = ({ size = 32, color = '#EF4444' }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M4 14h24M6 14c0 4 2 8 4 10s6 4 8 4 6-2 8-4 4-6 4-10M12 16c0 2 1 4 2 5M20 16c0 2-1 4-2 5M16 20c0 1.5-1 3-2 4"
      stroke={color}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const StreetlightIcon: React.FC<IconProps> = ({ size = 32, color = '#06B6D4' }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M16 2v6M10 8l-4.24-4.24M22 8l4.24-4.24M16 28v-6M10 24l-4.24 4.24M22 24l4.24 4.24M8 14c0 4.4 3.6 8 8 8s8-3.6 8-8"
      stroke={color}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const UnknownIcon: React.FC<IconProps> = ({ size = 32, color = '#94A3B8' }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="16" cy="16" r="14" stroke={color} strokeWidth="1.5" />
    <path
      d="M16 12a2 2 0 100-4 2 2 0 000 4zm-1 8h2v-4h-2v4z"
      fill={color}
    />
  </svg>
);

export const ConfidenceIcon: React.FC<IconProps> = ({ size = 32, color = '#6366F1' }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="16" cy="16" r="14" stroke={color} strokeWidth="1.5" />
    <path d="M13 18l-2-2m4 0l4-4" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const UploadIcon: React.FC<IconProps> = ({ size = 48, color = '#6366F1' }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M24 28V8M16 16l8-8 8 8M8 38h32"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const CheckIcon: React.FC<IconProps> = ({ size = 24, color = '#22C55E' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M20 6L9 17l-5-5" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
