import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getIssues, getIssueDetail, getIssueImages, getStatusHistory, updateIssueStatus } from '../api/issues';
import { TopBar } from '../components/Layout/TopBar';
import { GlassCard } from '../components/UI/GlassCard';
import { StatusBadge, CategoryBadge } from '../components/UI/Badges';
import { ConfidenceBar } from '../components/UI/ConfidenceBar';
import { Modal } from '../components/UI/Modal';
import styles from './IssuesPage.module.css';
import { useToast } from '../components/UI/Toast';

interface StatusHistoryItem {
  old_status: string;
  new_status: string;
  remarks: string;
  timestamp: string;
}

export const IssuesPage: React.FC = () => {
  const { issueId } = useParams();
  const navigate = useNavigate();
  const { token, profile } = useAuth();
  const { toasts, addToast, removeToast } = useToast();

  const [issues, setIssues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIssue, setSelectedIssue] = useState<any | null>(null);
  const [statusHistory, setStatusHistory] = useState<StatusHistoryItem[]>([]);
  const [issueImages, setIssueImages] = useState<string[]>([]);
  const [showModal, setShowModal] = useState(!!issueId);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');

  // Admin update state
  const [updateStatus, setUpdateStatus] = useState('');
  const [updateRemarks, setUpdateRemarks] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const loadIssues = async () => {
      try {
      const currentToken = token!;
        const data = await getIssues(currentToken, statusFilter || undefined, categoryFilter || undefined);
        setIssues(data);
      } catch (error) {
        addToast((error as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };

    loadIssues();
  }, [token, statusFilter, categoryFilter, addToast]);

  // When navigating directly to /issues/:issueId, load that issue's detail
  useEffect(() => {
    if (!issueId || !token) return;

    const loadIssueDetail = async () => {
      try {
        const detail = await getIssueDetail(issueId, token);
        setSelectedIssue(detail);
        setShowModal(true);

        const [history, images] = await Promise.all([
          getStatusHistory(issueId, token),
          getIssueImages(issueId, token),
        ]);
        setStatusHistory(history);
        setIssueImages(images);
      } catch (error) {
        console.error('Failed to load issue detail', error);
        addToast('Failed to load issue details', 'error');
        setShowModal(false);
      }
    };

    loadIssueDetail();
  }, [issueId, token, addToast]);

  const openIssueDetail = async (issue: any) => {
    setSelectedIssue(issue);
    setShowModal(true);
    navigate(`/issues/${issue.id}`);

    try {
      const currentToken = token!;
      const [history, images] = await Promise.all([
        getStatusHistory(issue.id, currentToken),
        getIssueImages(issue.id, currentToken),
      ]);
      setStatusHistory(history);
      setIssueImages(images);
    } catch (error) {
      console.error('Failed to load issue details', error);
    }
  };

  const handleStatusUpdate = async () => {
    if (!selectedIssue || !updateStatus) return;

    setUpdating(true);
    try {
      const currentToken = token!;
      await updateIssueStatus(selectedIssue.id, updateStatus, updateRemarks, currentToken);
      addToast('Issue status updated successfully', 'success');
      setUpdateStatus('');
      setUpdateRemarks('');

      // Reload issues list
      const data = await getIssues(currentToken, statusFilter || undefined, categoryFilter || undefined);
      setIssues(data);

      // Update selected issue
      const updated = data.find((i) => i.id === selectedIssue.id);
      if (updated) {
        setSelectedIssue(updated);
      }
    } catch (error) {
      addToast((error as Error).message, 'error');
    } finally {
      setUpdating(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const statuses = ['Reported', 'Accepted', 'Resolving', 'Resolved', 'Rejected'];
  const categories = ['Garbage', 'Pothole', 'Streetlight', 'Unknown'];

  return (
    <div className={styles.issuesPage}>
      <TopBar title="All Issues" />

      <div className={styles.content}>
        {/* Filters */}
        <div className={styles.filterSection}>
          <div className={styles.filterGroup}>
            <label className={styles.filterLabel}>Status</label>
            <div className={styles.filterPills}>
              <button
                className={`${styles.pill} ${!statusFilter ? styles.active : ''}`}
                onClick={() => setStatusFilter('')}
              >
                All
              </button>
              {statuses.map((status) => (
                <button
                  key={status}
                  className={`${styles.pill} ${statusFilter === status ? styles.active : ''}`}
                  onClick={() => setStatusFilter(status)}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.filterGroup}>
            <label className={styles.filterLabel}>Category</label>
            <div className={styles.filterPills}>
              <button
                className={`${styles.pill} ${!categoryFilter ? styles.active : ''}`}
                onClick={() => setCategoryFilter('')}
              >
                All
              </button>
              {categories.map((category) => (
                <button
                  key={category}
                  className={`${styles.pill} ${categoryFilter === category ? styles.active : ''}`}
                  onClick={() => setCategoryFilter(category)}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Issues Grid */}
        {loading ? (
          <div className={styles.loadingState}>
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className={styles.skeleton} />
            ))}
          </div>
        ) : issues.length > 0 ? (
          <div className={styles.issuesGrid}>
            {issues.map((issue) => (
              <GlassCard
                key={issue.id}
                className={styles.issueCard}
                onClick={() => openIssueDetail(issue)}
              >
                {issue.image_url && (
                  <img src={issue.image_url} alt={issue.location} className={styles.cardImage} />
                )}
                <div className={styles.cardContent}>
                  <div className={styles.cardBadges}>
                    <CategoryBadge category={issue.category} />
                    <StatusBadge status={issue.status} />
                  </div>
                  <h4 className={styles.cardTitle}>{issue.location}</h4>
                  <p className={styles.cardMeta}>Issue #{issue.issue_number}</p>
                  <ConfidenceBar confidence={issue.confidence} showLabel={false} size="small" />
                  <p className={styles.cardDate}>{formatDate(issue.created_at)}</p>
                </div>
              </GlassCard>
            ))}
          </div>
        ) : (
          <GlassCard className={styles.emptyState}>
            <p>No issues found matching your filters.</p>
          </GlassCard>
        )}
      </div>

      {/* Detail Modal */}
      <Modal isOpen={showModal} onClose={() => {
        setShowModal(false);
        navigate('/issues');
      }} title={selectedIssue ? `Issue #${selectedIssue.issue_number}` : ''} size="large">
        {selectedIssue && (
          <div className={styles.detailContent}>
            {/* Images */}
            {issueImages.length > 0 && (
              <div className={styles.imagesSection}>
                <h4>Images</h4>
                <div className={styles.imageGrid}>
                  {issueImages.map((image, idx) => (
                    <img key={idx} src={image} alt={`Issue ${idx}`} className={styles.detailImage} />
                  ))}
                </div>
              </div>
            )}

            {/* Details */}
            <div className={styles.detailSection}>
              <h4>Details</h4>
              <div className={styles.detailRow}>
                <span className={styles.label}>Category:</span>
                <CategoryBadge category={selectedIssue.category} />
              </div>
              <div className={styles.detailRow}>
                <span className={styles.label}>Status:</span>
                <StatusBadge status={selectedIssue.status} />
              </div>
              <div className={styles.detailRow}>
                <span className={styles.label}>Location:</span>
                <span>{selectedIssue.location}</span>
              </div>
              <div className={styles.detailRow}>
                <span className={styles.label}>Confidence:</span>
                <ConfidenceBar confidence={selectedIssue.confidence} showLabel={true} size="medium" />
              </div>
            </div>

            {/* Status Timeline */}
            {statusHistory.length > 0 && (
              <div className={styles.timelineSection}>
                <h4>Status History</h4>
                <div className={styles.timeline}>
                  {statusHistory.map((history, idx) => (
                    <div key={idx} className={styles.timelineItem}>
                      <div className={styles.timelineDot} />
                      {idx < statusHistory.length - 1 && <div className={styles.timelineLine} />}
                      <div className={styles.timelineContent}>
                        <p className={styles.timelineStatus}>
                          {history.old_status} → {history.new_status}
                        </p>
                        {history.remarks && (
                          <p className={styles.timelineRemarks}>{history.remarks}</p>
                        )}
                        <p className={styles.timelineDate}>{formatDate(history.timestamp)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Admin Status Update */}
            {profile?.role === 'admin' && (
              <div className={styles.adminSection}>
                <h4>Update Status (Admin)</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <select
                    className={styles.statusSelect}
                    value={updateStatus}
                    onChange={(e) => setUpdateStatus(e.target.value)}
                  >
                    <option value="">Select new status</option>
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>

                  <textarea
                    className={styles.remarksTextarea}
                    placeholder="Add remarks (optional)"
                    value={updateRemarks}
                    onChange={(e) => setUpdateRemarks(e.target.value)}
                    rows={3}
                  />

                  <button
                    className={styles.updateBtn}
                    onClick={handleStatusUpdate}
                    disabled={!updateStatus || updating}
                  >
                    {updating ? 'Updating...' : 'Update Status'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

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
