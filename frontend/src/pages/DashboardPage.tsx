import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getDashboard } from '../api/issues';
import { TopBar } from '../components/Layout/TopBar';
import { GlassCard } from '../components/UI/GlassCard';
import { StatusBadge, CategoryBadge } from '../components/UI/Badges';
import { ConfidenceBar } from '../components/UI/ConfidenceBar';
import styles from './DashboardPage.module.css';
import { useToast } from '../components/UI/Toast';
import { useNavigate } from 'react-router-dom';

export const DashboardPage: React.FC = () => {
  const { userId, token, profile } = useAuth();
  const navigate = useNavigate();
  const { toasts, addToast, removeToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total_issues: 0,
    resolved: 0,
    pending: 0,
    rejected: 0,
  });
  const [issues, setIssues] = useState<any[]>([]);

  useEffect(() => {
    if (!userId || !token) {
      setLoading(false);
      return;
    }

    const loadData = async () => {
      try {
        const data = await getDashboard(userId, token);
        setStats(data.user_stats);
        setIssues(data.issues);
      } catch (error) {
        addToast((error as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [userId, token, addToast]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 30) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className={styles.dashboard}>
      <TopBar title="Dashboard" />

      <div className={styles.content}>
        <div className={styles.greeting}>
          <h2>Welcome{profile?.full_name ? ` back, ${profile.full_name}` : ''}!</h2>
          <p>Here&apos;s your civic reporting overview</p>
        </div>

        {/* Stats Row */}
        <div className={styles.statsGrid}>
          <GlassCard className={styles.statCard}>
            <div className={styles.statIcon}>📊</div>
            <div className={styles.statValue}>{stats.total_issues}</div>
            <div className={styles.statLabel}>Total Issues</div>
          </GlassCard>

          <GlassCard className={styles.statCard}>
            <div className={styles.statIcon}>✓</div>
            <div className={styles.statValue} style={{ color: '#22C55E' }}>
              {stats.resolved}
            </div>
            <div className={styles.statLabel}>Resolved</div>
          </GlassCard>

          <GlassCard className={styles.statCard}>
            <div className={styles.statIcon}>⏳</div>
            <div className={styles.statValue} style={{ color: '#F59E0B' }}>
              {stats.pending}
            </div>
            <div className={styles.statLabel}>Pending</div>
          </GlassCard>

          <GlassCard className={styles.statCard}>
            <div className={styles.statIcon}>✕</div>
            <div className={styles.statValue} style={{ color: '#EF4444' }}>
              {stats.rejected}
            </div>
            <div className={styles.statLabel}>Rejected</div>
          </GlassCard>
        </div>

        {/* My Issues Section */}
        <div className={styles.issuesSection}>
          <div className={styles.sectionHeader}>
            <h3>My Recent Issues</h3>
            <button
              className={styles.viewAllBtn}
              onClick={() => navigate('/issues')}
            >
              View All →
            </button>
          </div>

          {loading ? (
            <div className={styles.loadingState}>
              {[1, 2, 3].map((i) => (
                <div key={i} className={styles.skeleton} />
              ))}
            </div>
          ) : issues.length > 0 ? (
            <div className={styles.issuesList}>
              {issues.slice(0, 5).map((issue) => (
                <GlassCard
                  key={issue.id}
                  className={styles.issueCard}
                  onClick={() => navigate(`/issues/${issue.id}`)}
                >
                  <div className={styles.issueHeader}>
                    <div className={styles.issueBadges}>
                      <CategoryBadge category={issue.category} />
                      <StatusBadge status={issue.status} />
                    </div>
                    <span className={styles.issueNumber}>#{issue.issue_number}</span>
                  </div>

                  <div className={styles.issueLocation}>{issue.location}</div>

                  <div className={styles.issueTimestamp}>
                    {formatDate(issue.created_at)}
                  </div>

                  <div className={styles.confidenceSection}>
                    <ConfidenceBar
                      confidence={issue.confidence}
                      showLabel={false}
                      size="small"
                    />
                  </div>
                </GlassCard>
              ))}
            </div>
          ) : (
            <GlassCard className={styles.emptyState}>
              <p>No issues reported yet. Start by creating a new report!</p>
              <button
                className={styles.createBtn}
                onClick={() => navigate('/report')}
              >
                Create Report
              </button>
            </GlassCard>
          )}
        </div>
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
