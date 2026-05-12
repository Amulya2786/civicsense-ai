import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { predictIssue, reportIssue } from '../api/issues';
import { TopBar } from '../components/Layout/TopBar';
import { GlassCard } from '../components/UI/GlassCard';
import { CircularProgress } from '../components/UI/ConfidenceBar';
import {
  GarbageIcon,
  PotholeIcon,
  StreetlightIcon,
  UnknownIcon,
  UploadIcon,
  CheckIcon,
} from '../components/UI/Icons';
import styles from './ReportPage.module.css';
import { useToast } from '../components/UI/Toast';
import { useNavigate } from 'react-router-dom';

export const ReportPage: React.FC = () => {
  const { userId, token } = useAuth();
  const navigate = useNavigate();
  const { toasts, addToast, removeToast } = useToast();

  // Image upload state
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Form state
  const [location, setLocation] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [description, setDescription] = useState('');

  // Detection state
  const [detecting, setDetecting] = useState(false);
  const [prediction, setPrediction] = useState<any>(null);

  // Submit state
  const [submitting, setSubmitting] = useState(false);
  const [successState, setSuccessState] = useState<{ issueNumber: number } | null>(null);

  const handleImageSelect = (file: File) => {
    if (file.type.startsWith('image/')) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      addToast('Please select a valid image file', 'error');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.currentTarget.classList.add(styles.dragActive);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.currentTarget.classList.remove(styles.dragActive);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.currentTarget.classList.remove(styles.dragActive);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleImageSelect(files[0]);
    }
  };

  const handleDetect = async () => {
    if (!imageFile || !location || !latitude || !longitude) {
      addToast('Please fill in all fields and select an image', 'error');
      return;
    }

    setDetecting(true);
    try {
      const currentToken = token!;
      const result = await predictIssue(
        {
          image: imageFile,
          location,
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
        },
        currentToken
      );
      setPrediction(result);
      addToast('Issue detected successfully!', 'success');
    } catch (error) {
      addToast((error as Error).message, 'error');
    } finally {
      setDetecting(false);
    }
  };

  const handleSubmit = async () => {
    if (!imageFile || !location || !latitude || !longitude || !prediction) {
      addToast('Please complete detection first', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const currentUserId = userId!;
      const currentToken = token!;

      const result = await reportIssue(
        {
          image: imageFile,
          location,
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
          description,
          user_id: currentUserId,
        },
        currentToken
      );
      setSuccessState({ issueNumber: result.issue_number });
      addToast('Report submitted successfully!', 'success');

      // Reset form after 3 seconds
      setTimeout(() => {
        resetForm();
      }, 3000);
    } catch (error) {
      addToast((error as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setImageFile(null);
    setImagePreview(null);
    setLocation('');
    setLatitude('');
    setLongitude('');
    setDescription('');
    setPrediction(null);
    setSuccessState(null);
  };

  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'garbage':
        return <GarbageIcon size={48} />;
      case 'pothole':
        return <PotholeIcon size={48} />;
      case 'streetlight':
        return <StreetlightIcon size={48} />;
      default:
        return <UnknownIcon size={48} />;
    }
  };

  if (successState) {
    return (
      <div className={styles.reportPage}>
        <TopBar title="Report Issue" />
        <div className={styles.content}>
          <div className={styles.successContainer}>
            <GlassCard className={styles.successCard}>
              <div className={styles.successIcon}>
                <CheckIcon size={64} />
              </div>
              <h2 className={styles.successTitle}>Report Submitted!</h2>
              <p className={styles.successMessage}>
                Your civic issue report has been successfully submitted.
              </p>
              <p className={styles.issueNumber}>Issue #{successState.issueNumber}</p>
              <button className={styles.dashboardBtn} onClick={() => navigate('/dashboard')}>
                Return to Dashboard
              </button>
            </GlassCard>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.reportPage}>
      <TopBar title="Report Issue" />

      <div className={styles.content}>
        <div className={styles.container}>
          {/* Left Panel - Image Upload */}
          <div className={styles.leftPanel}>
            <h3 className={styles.panelTitle}>Issue Image</h3>

            {!imagePreview ? (
              <div
                className={styles.uploadZone}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <UploadIcon />
                <h4>Drag and drop your image</h4>
                <p>or click to select a file</p>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    if (e.target.files?.[0]) {
                      handleImageSelect(e.target.files[0]);
                    }
                  }}
                  className={styles.fileInput}
                />
              </div>
            ) : (
              <div className={styles.imagePreviewContainer}>
                <img src={imagePreview} alt="Preview" className={styles.imagePreview} />
                <button
                  className={styles.removeBtn}
                  onClick={() => {
                    setImageFile(null);
                    setImagePreview(null);
                  }}
                >
                  Remove
                </button>

                {detecting && (
                  <div className={styles.scanOverlay}>
                    <div className={styles.scanLine} />
                    <span>Analyzing...</span>
                  </div>
                )}
              </div>
            )}

            {imagePreview && !prediction && (
              <button
                className={`${styles.detectBtn} ${detecting ? styles.loading : ''}`}
                onClick={handleDetect}
                disabled={detecting}
              >
                {detecting ? 'Detecting...' : 'Detect Issue'}
              </button>
            )}

            {prediction && (
              <GlassCard className={styles.verdictCard}>
                <div className={styles.verdictHeader}>
                  {getCategoryIcon(prediction.category)}
                  <div>
                    <h4 className={styles.categoryName}>{prediction.category}</h4>
                    <p className={styles.modelName}>by {prediction.model_name}</p>
                  </div>
                </div>

                <div className={styles.confidenceCircle}>
                  <CircularProgress confidence={prediction.confidence} size={140} />
                </div>

                {prediction.pipeline_log && (
                  <details className={styles.logAccordion}>
                    <summary>Pipeline Log</summary>
                    <pre className={styles.logContent}>
                      {prediction.pipeline_log.join('\n')}
                    </pre>
                  </details>
                )}
              </GlassCard>
            )}
          </div>

          {/* Right Panel - Form */}
          <div className={styles.rightPanel}>
            <h3 className={styles.panelTitle}>Issue Details</h3>

            <GlassCard className={styles.formCard}>
              <div className={styles.formGroup}>
                <label className={styles.label}>Location Name *</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="e.g., 5th Avenue & Main Street"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>

              <div className={styles.coordsRow}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Latitude *</label>
                  <input
                    type="number"
                    step="0.000001"
                    className={styles.input}
                    placeholder="40.7128"
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Longitude *</label>
                  <input
                    type="number"
                    step="0.000001"
                    className={styles.input}
                    placeholder="-74.0060"
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Description</label>
                <textarea
                  className={styles.textarea}
                  placeholder="Describe the issue in detail..."
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <button
                className={`${styles.submitBtn} ${submitting ? styles.loading : ''}`}
                onClick={handleSubmit}
                disabled={!prediction || submitting}
              >
                {submitting ? 'Submitting...' : 'Submit Report'}
              </button>
            </GlassCard>
          </div>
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
