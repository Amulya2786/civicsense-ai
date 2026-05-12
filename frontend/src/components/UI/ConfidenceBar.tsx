import React from 'react';
import styles from './ConfidenceBar.module.css';

interface ConfidenceBarProps {
  confidence: number;
  showLabel?: boolean;
  size?: 'small' | 'medium' | 'large';
}

export const ConfidenceBar: React.FC<ConfidenceBarProps> = ({
  confidence,
  showLabel = true,
  size = 'medium',
}) => {
  const percentage = Math.min(100, Math.max(0, confidence * 100));

  let colorClass = '';
  if (confidence >= 0.75) {
    colorClass = styles.greenGlow;
  } else if (confidence >= 0.5) {
    colorClass = styles.amberGlow;
  } else {
    colorClass = styles.redGlow;
  }

  const sizeClass =
    size === 'small' ? styles.small : size === 'large' ? styles.large : styles.medium;

  return (
    <div className={`${styles.container} ${sizeClass}`}>
      {showLabel && (
        <div className={styles.label}>
          <span className={styles.labelText}>Confidence</span>
          <span className={styles.percentage}>{percentage.toFixed(1)}%</span>
        </div>
      )}
      <div className={styles.barContainer}>
        <div className={`${styles.bar} ${colorClass}`} style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
};

interface CircularProgressProps {
  confidence: number;
  size?: number;
}

export const CircularProgress: React.FC<CircularProgressProps> = ({ confidence, size = 120 }) => {
  const percentage = Math.min(100, Math.max(0, confidence * 100));
  const circumference = 2 * Math.PI * 45;
  const offset = circumference - (percentage / 100) * circumference;

  let colorClass = '';
  if (confidence >= 0.75) {
    colorClass = '#22C55E';
  } else if (confidence >= 0.5) {
    colorClass = '#F59E0B';
  } else {
    colorClass = '#EF4444';
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r="45"
          fill="none"
          stroke="rgba(99, 102, 241, 0.1)"
          strokeWidth="8"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r="45"
          fill="none"
          stroke={colorClass}
          strokeWidth="8"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
          strokeLinecap="round"
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <span style={{ fontSize: '24px', fontWeight: 'bold', color: colorClass }}>
          {percentage.toFixed(0)}%
        </span>
        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>confidence</span>
      </div>
    </div>
  );
};
