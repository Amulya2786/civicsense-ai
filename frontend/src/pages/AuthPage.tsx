import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { signIn, signUp } from '../api/auth';
import styles from './AuthPage.module.css';
import { useToast } from '../components/UI/Toast';

export const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { toasts, addToast, removeToast } = useToast();

  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin');

  // Sign in form state
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [signInLoading, setSignInLoading] = useState(false);

  // Sign up form state
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [signUpFullName, setSignUpFullName] = useState('');
  const [signUpLoading, setSignUpLoading] = useState(false);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignInLoading(true);

    try {
      const response = await signIn({
        email: signInEmail,
        password: signInPassword,
      });

      login(response.user_id, response.access_token, response.user);
      addToast('Signed in successfully!', 'success');
      navigate('/dashboard');
    } catch (error) {
      addToast((error as Error).message || 'Sign in failed', 'error');
    } finally {
      setSignInLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignUpLoading(true);

    try {
      const response = await signUp({
        email: signUpEmail,
        password: signUpPassword,
        full_name: signUpFullName,
      });

      login(response.user_id, response.access_token, response.user);
      addToast('Account created successfully!', 'success');
      navigate('/dashboard');
    } catch (error) {
      addToast((error as Error).message || 'Sign up failed', 'error');
    } finally {
      setSignUpLoading(false);
    }
  };

  return (
    <div className={styles.authContainer}>
      <div className={styles.background} />

      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.logo}>
            <span className={styles.logoIcon}>◆</span>
          </div>
          <h1 className={styles.title}>CivicSense</h1>
          <p className={styles.subtitle}>AI-Powered Civic Issue Reporter</p>
        </div>

        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${activeTab === 'signin' ? styles.active : ''}`}
            onClick={() => setActiveTab('signin')}
          >
            Sign In
          </button>
          <button
            className={`${styles.tab} ${activeTab === 'signup' ? styles.active : ''}`}
            onClick={() => setActiveTab('signup')}
          >
            Sign Up
          </button>
        </div>

        <div className={styles.content}>
          {activeTab === 'signin' ? (
            <form onSubmit={handleSignIn} className={styles.form}>
              <div className={styles.formGroup}>
                <label className={styles.label}>Email</label>
                <input
                  type="email"
                  className={styles.input}
                  placeholder="your@email.com"
                  value={signInEmail}
                  onChange={(e) => setSignInEmail(e.target.value)}
                  required
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Password</label>
                <input
                  type="password"
                  className={styles.input}
                  placeholder="••••••••"
                  value={signInPassword}
                  onChange={(e) => setSignInPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className={`${styles.submitBtn} ${signInLoading ? styles.loading : ''}`}
                disabled={signInLoading}
              >
                {signInLoading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSignUp} className={styles.form}>
              <div className={styles.formGroup}>
                <label className={styles.label}>Full Name</label>
                <input
                  type="text"
                  className={styles.input}
                  placeholder="John Doe"
                  value={signUpFullName}
                  onChange={(e) => setSignUpFullName(e.target.value)}
                  required
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Email</label>
                <input
                  type="email"
                  className={styles.input}
                  placeholder="your@email.com"
                  value={signUpEmail}
                  onChange={(e) => setSignUpEmail(e.target.value)}
                  required
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Password</label>
                <input
                  type="password"
                  className={styles.input}
                  placeholder="••••••••"
                  value={signUpPassword}
                  onChange={(e) => setSignUpPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className={`${styles.submitBtn} ${signUpLoading ? styles.loading : ''}`}
                disabled={signUpLoading}
              >
                {signUpLoading ? 'Creating account...' : 'Create Account'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Toast notifications */}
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
