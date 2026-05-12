import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import styles from './TopBar.module.css';

interface TopBarProps {
  title?: string;
}

export const TopBar: React.FC<TopBarProps> = ({ title = 'CivicSense' }) => {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  return (
    <header className={styles.topBar}>
      <div className={styles.left}>
        <h1 className={styles.title}>{title}</h1>
      </div>

      <div className={styles.right}>
        {profile && (
          <>
            <div className={styles.userInfo}>
              <span className={styles.userName}>{profile.full_name}</span>
              {profile.role === 'admin' && <span className={styles.adminBadge}>Admin</span>}
            </div>
            <div className={styles.avatar}>{profile.full_name.charAt(0).toUpperCase()}</div>
          </>
        )}
        <button className={styles.logoutBtn} onClick={handleLogout}>
          ⌘
        </button>
      </div>
    </header>
  );
};
