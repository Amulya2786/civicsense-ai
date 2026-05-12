import React from 'react';
import styles from './Badges.module.css';

interface StatusBadgeProps {
  status: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  let colorClass = '';
  let displayText = status;

  switch (status.toLowerCase()) {
    case 'reported':
      colorClass = styles.statusReported;
      break;
    case 'accepted':
      colorClass = styles.statusAccepted;
      break;
    case 'resolving':
      colorClass = styles.statusResolving;
      break;
    case 'resolved':
      colorClass = styles.statusResolved;
      break;
    case 'rejected':
      colorClass = styles.statusRejected;
      break;
    default:
      colorClass = styles.statusDefault;
  }

  return <span className={`${styles.badge} ${colorClass}`}>{displayText}</span>;
};

interface CategoryBadgeProps {
  category: string;
}

export const CategoryBadge: React.FC<CategoryBadgeProps> = ({ category }) => {
  let colorClass = '';
  const displayText = category.charAt(0).toUpperCase() + category.slice(1).toLowerCase();

  switch (category.toLowerCase()) {
    case 'garbage':
      colorClass = styles.categoryGarbage;
      break;
    case 'pothole':
      colorClass = styles.categoryPothole;
      break;
    case 'streetlight':
      colorClass = styles.categoryStreetlight;
      break;
    case 'unknown':
      colorClass = styles.categoryUnknown;
      break;
    default:
      colorClass = styles.categoryDefault;
  }

  return <span className={`${styles.badge} ${colorClass}`}>{displayText}</span>;
};
