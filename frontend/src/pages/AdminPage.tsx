import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getAdminStats, getIssues } from '../api/issues';
import { getProfiles, promoteToAdmin, demoteAdmin } from '../api/profiles';
import { TopBar } from '../components/Layout/TopBar';
import { GlassCard } from '../components/UI/GlassCard';
import { StatusBadge, CategoryBadge } from '../components/UI/Badges';
import { ConfidenceBar } from '../components/UI/ConfidenceBar';
import styles from './AdminPage.module.css';
import { useToast } from '../components/UI/Toast';

interface AdminStats {
  total_issues: number;
  pending: number;
  resolved: number;
  rejected: number;
  by_category: Record<string, number>;
}

export const AdminPage: React.FC = () => {
  const { profile, token } = useAuth();
  const navigate = useNavigate();
  const { toasts, addToast, removeToast } = useToast();

  const [activeTab, setActiveTab] = useState<'overview' | 'issues' | 'users'>('overview');
  const [stats, setStats] = useState<AdminStats>({
    total_issues: 0,
    pending: 0,
    resolved: 0,
    rejected: 0,
    by_category: {},
  });
  const [issues, setIssues] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const currentToken = token!;
        const [statsData, issuesData, usersData] = await Promise.all([
          getAdminStats(currentToken),
          getIssues(currentToken),
          getProfiles(currentToken),
        ]);
        setStats(statsData);
        setIssues(issuesData);
        setUsers(usersData);
      } catch (error) {
        addToast((error as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [token, addToast]);

  const handlePromoteUser = async (email: string) => {
    const currentToken = token!;

    try {
      await promoteToAdmin(email, currentToken);
      addToast(`${email} promoted to admin`, 'success');

      // Reload users
      const usersData = await getProfiles(currentToken);
      setUsers(usersData);
    } catch (error) {
      addToast((error as Error).message, 'error');
    }
  };

  const handleDemoteUser = async (email: string) => {
    const currentToken = token!;

    try {
      await demoteAdmin(email, currentToken);
      addToast(`${email} demoted from admin`, 'success');

      // Reload users
      const usersData = await getProfiles(currentToken);
      setUsers(usersData);
    } catch (error) {
      addToast((error as Error).message, 'error');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const categoryColors = ['#F59E0B', '#EF4444', '#06B6D4', '#94A3B8'];

  return (
    <div className={styles.adminPage}>
      <TopBar title="Admin Panel" />

      <div className={styles.content}>
        {/* Tabs */}
        <div className={styles.tabBar}>
          <button
            className={`${styles.tabBtn} ${activeTab === 'overview' ? styles.active : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button
            className={`${styles.tabBtn} ${activeTab === 'issues' ? styles.active : ''}`}
            onClick={() => setActiveTab('issues')}
          >
            Issues
          </button>
          <button
            className={`${styles.tabBtn} ${activeTab === 'users' ? styles.active : ''}`}
            onClick={() => setActiveTab('users')}
          >
            Users
          </button>
        </div>

        {loading ? (
          <div className={styles.loadingState}>
            <p>Loading admin data...</p>
          </div>
        ) : (
          <>
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className={styles.overviewTab}>
                <div className={styles.statsGrid}>
                  <GlassCard className={styles.statCard}>
                    <div className={styles.statLabel}>Total Issues</div>
                    <div className={styles.statValue}>{stats.total_issues}</div>
                  </GlassCard>

                  <GlassCard className={styles.statCard}>
                    <div className={styles.statLabel}>Pending</div>
                    <div className={styles.statValue} style={{ color: '#F59E0B' }}>
                      {stats.pending}
                    </div>
                  </GlassCard>

                  <GlassCard className={styles.statCard}>
                    <div className={styles.statLabel}>Resolved</div>
                    <div className={styles.statValue} style={{ color: '#22C55E' }}>
                      {stats.resolved}
                    </div>
                  </GlassCard>

                  <GlassCard className={styles.statCard}>
                    <div className={styles.statLabel}>Rejected</div>
                    <div className={styles.statValue} style={{ color: '#EF4444' }}>
                      {stats.rejected}
                    </div>
                  </GlassCard>
                </div>

                {/* Category Chart */}
                {Object.keys(stats.by_category).length > 0 && (
                  <GlassCard className={styles.chartCard}>
                    <h3 className={styles.chartTitle}>Issues by Category</h3>
                    <div className={styles.categoryChart}>
                      {Object.entries(stats.by_category).map(([category, count], idx) => {
                        const total = stats.total_issues || 1;
                        const percentage = ((count as number) / total) * 100;
                        return (
                          <div key={category} className={styles.categoryRow}>
                            <div className={styles.categoryName}>{category}</div>
                            <div className={styles.categoryBar}>
                              <div
                                className={styles.categoryFill}
                                style={{
                                  width: `${percentage}%`,
                                  background: categoryColors[idx % categoryColors.length],
                                }}
                              />
                            </div>
                            <div className={styles.categoryCount}>
                              {count} ({percentage.toFixed(1)}%)
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </GlassCard>
                )}

                {/* Recent Issues */}
                <GlassCard className={styles.recentCard}>
                  <h3 className={styles.chartTitle}>Recent Issues</h3>
                  <div className={styles.recentList}>
                    {issues.slice(0, 5).map((issue) => (
                      <div key={issue.id} className={styles.recentItem}>
                        <div className={styles.recentInfo}>
                          <div>
                            <p className={styles.recentTitle}>#{issue.issue_number} - {issue.location}</p>
                            <p className={styles.recentMeta}>
                              {formatDate(issue.created_at)}
                            </p>
                          </div>
                        </div>
                        <div className={styles.recentBadges}>
                          <CategoryBadge category={issue.category} />
                          <StatusBadge status={issue.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                </GlassCard>
              </div>
            )}

            {/* Issues Tab */}
            {activeTab === 'issues' && (
              <div className={styles.issuesTab}>
                <GlassCard className={styles.tableCard}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Issue #</th>
                        <th>Category</th>
                        <th>Location</th>
                        <th>Status</th>
                        <th>Confidence</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {issues.map((issue) => (
                        <tr key={issue.id}>
                          <td className={styles.cellId}>#{issue.issue_number}</td>
                          <td>
                            <CategoryBadge category={issue.category} />
                          </td>
                          <td className={styles.cellLocation}>{issue.location}</td>
                          <td>
                            <StatusBadge status={issue.status} />
                          </td>
                          <td className={styles.cellConfidence}>
                            <div style={{ minWidth: '120px' }}>
                              <ConfidenceBar
                                confidence={issue.confidence}
                                showLabel={false}
                                size="small"
                              />
                            </div>
                          </td>
                          <td className={styles.cellDate}>{formatDate(issue.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </GlassCard>
              </div>
            )}

            {/* Users Tab */}
            {activeTab === 'users' && (
              <div className={styles.usersTab}>
                <GlassCard className={styles.tableCard}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Email</th>
                        <th>Name</th>
                        <th>Role</th>
                        <th>Joined</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((user) => (
                        <tr key={user.user_id}>
                          <td className={styles.cellEmail}>{user.email}</td>
                          <td>{user.full_name}</td>
                          <td>
                            <span
                              style={{
                                padding: '4px 8px',
                                background:
                                  user.role === 'admin'
                                    ? 'rgba(245, 158, 11, 0.1)'
                                    : 'rgba(99, 102, 241, 0.1)',
                                color: user.role === 'admin' ? '#F59E0B' : '#6366F1',
                                borderRadius: '4px',
                                fontSize: '12px',
                                fontWeight: '600',
                              }}
                            >
                              {user.role === 'admin' ? 'Admin' : 'User'}
                            </span>
                          </td>
                          <td className={styles.cellDate}>{formatDate(user.created_at)}</td>
                          <td className={styles.cellActions}>
                            {user.role === 'admin' ? (
                              <button
                                className={styles.demoteBtn}
                                onClick={() => handleDemoteUser(user.email)}
                              >
                                Demote
                              </button>
                            ) : (
                              <button
                                className={styles.promoteBtn}
                                onClick={() => handlePromoteUser(user.email)}
                              >
                                Promote
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </GlassCard>
              </div>
            )}
          </>
        )}
      </div>

      {/* Toast Container */}
      <div style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 999 }}>
        {toasts.map((toast) => (
          <div
            key={toast.id}
            style={{
              padding: '12px 16px',
              marginBottom: '12px',
              borderRadius: '8px',
              background:
                toast.type === 'success'
                  ? 'rgba(34, 197, 94, 0.1)'
                  : 'rgba(239, 68, 68, 0.1)',
              border: `1px solid ${toast.type === 'success' ? '#22C55E' : '#EF4444'}`,
              color: toast.type === 'success' ? '#22C55E' : '#EF4444',
              fontSize: '14px',
              animation: 'slideUp 0.3s ease',
            }}
            onClick={() => removeToast(toast.id)}
          >
            {toast.message}
          </div>
        ))}
      </div>
    </div>
  );
};
