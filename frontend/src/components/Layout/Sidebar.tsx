import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import styles from './Sidebar.module.css';

export const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile } = useAuth();

  const isActive = (path: string) => location.pathname === path;

  const isAdmin = profile?.role === 'admin';

  return (
    <aside className={styles.sidebar}>
      <div className={styles.logo}>
        <div className={styles.logoIcon}>◆</div>
      </div>

      <nav className={styles.nav}>
        <button
          className={`${styles.navItem} ${isActive('/dashboard') ? styles.active : ''}`}
          onClick={() => navigate('/dashboard')}
          title="Dashboard"
        >
          <span className={styles.icon}>◈</span>
        </button>

        <button
          className={`${styles.navItem} ${isActive('/report') ? styles.active : ''}`}
          onClick={() => navigate('/report')}
          title="Report Issue"
        >
          <span className={styles.icon}>⚠</span>
        </button>

        <button
          className={`${styles.navItem} ${isActive('/issues') ? styles.active : ''}`}
          onClick={() => navigate('/issues')}
          title="All Issues"
        >
          <span className={styles.icon}>📋</span>
        </button>

        {isAdmin && (
          <button
            className={`${styles.navItem} ${isActive('/admin') ? styles.active : ''}`}
            onClick={() => navigate('/admin')}
            title="Admin Panel"
          >
            <span className={styles.icon}>⚙</span>
          </button>
        )}
      </nav>
    </aside>
  );
};
