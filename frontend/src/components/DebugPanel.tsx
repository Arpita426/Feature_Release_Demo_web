import React from 'react';
import { X, RefreshCw, CheckCircle2, AlertCircle, Server, Moon, Sparkles, HelpCircle } from 'lucide-react';
import { FeatureFlag } from '../types/feature';
import { AuthUser } from '../types/auth';

interface DebugPanelProps {
  isOpen: boolean;
  onClose: () => void;
  environment: string;
  isConnected: boolean;
  features: FeatureFlag[];
  lastFetched: Date | null;
  onRefresh: () => void;
  isLoading: boolean;
  error: string | null;
  darkMode: boolean;
  newCheckout: boolean;
  user: AuthUser;
}

export const DebugPanel: React.FC<DebugPanelProps> = ({
  isOpen,
  onClose,
  environment,
  isConnected,
  features,
  lastFetched,
  onRefresh,
  isLoading,
  error,
  darkMode,
  newCheckout,
  user,
}) => {
  if (!isOpen) return null;

  const darkModeFlag = features.find((f) => f.key === 'dark-mode');
  const newCheckoutFlag = features.find((f) => f.key === 'new-checkout');

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="debug-panel-modal" onClick={(e) => e.stopPropagation()}>
        <div className="debug-panel-header">
          <div className="debug-title">
            <Server size={20} className="debug-icon" />
            <div>
              <h3>SDK Feature Flags Console</h3>
              <p className="debug-subtitle">DemoStore Backend ↔ Rollout Platform Connection</p>
            </div>
          </div>
          <button className="modal-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="debug-panel-content">
          {/* Connection Status Card */}
          <div className={`connection-card ${isConnected ? 'connected' : 'error'}`}>
            <div className="connection-status-header">
              {isConnected ? (
                <>
                  <CheckCircle2 size={20} className="status-icon success" />
                  <span>Connected to Rollout Platform</span>
                </>
              ) : (
                <>
                  <AlertCircle size={20} className="status-icon error" />
                  <span>Connection Fallback Mode</span>
                </>
              )}
            </div>

            <div className="connection-details-grid">
              <div className="detail-item">
                <span className="detail-label">Connected Environment</span>
                <span className="detail-value highlight">{environment}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">SDK Key Location</span>
                <span className="detail-value">Demo Backend (.env)</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Authenticated User</span>
                <span className="detail-value">{user.fullName} ({user.email})</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Last Fetched</span>
                <span className="detail-value">
                  {lastFetched ? lastFetched.toLocaleTimeString() : 'Never'}
                </span>
              </div>
              <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                <span className="detail-label">Rollout User ID (Read-Only Database ID)</span>
                <code className="detail-value" style={{ fontSize: '12px', wordBreak: 'break-all' }}>
                  {user.id}
                </code>
              </div>
            </div>

            {error && (
              <div className="debug-error-box">
                <strong>Error details:</strong> {error}
              </div>
            )}
          </div>

          {/* Feature Flags Active State List */}
          <div className="features-list-section">
            <div className="section-title-bar">
              <h4>Consumed Feature Flags ({features.length})</h4>
              <button
                className="refresh-features-btn"
                onClick={onRefresh}
                disabled={isLoading}
              >
                <RefreshCw size={14} className={isLoading ? 'spin' : ''} />
                {isLoading ? 'Fetching...' : 'Refresh Features'}
              </button>
            </div>

            <div className="feature-cards-grid">
              {/* Dark Mode Flag Card */}
              <div className={`feature-card ${darkMode ? 'enabled' : 'disabled'}`}>
                <div className="feature-card-header">
                  <div className="feature-card-title">
                    <Moon size={18} />
                    <code>dark-mode</code>
                  </div>
                  <span className={`status-badge ${darkMode ? 'on' : 'off'}`}>
                    {darkMode ? 'ENABLED (ON)' : 'DISABLED (OFF)'}
                  </span>
                </div>
                <p className="feature-card-desc">
                  Dynamically toggles full DemoStore visual theme between Light and Dark mode.
                </p>
                <div className="feature-effect">
                  <strong>Current Effect:</strong> {darkMode ? '🌙 Dark Mode Active' : '☀️ Light Mode Active'}
                  {darkModeFlag && (
                    <span>
                      {' '}
                      · Rollout: {darkModeFlag.rolloutPercentage ?? 0}% (for {darkModeFlag.evaluatedForUser || user.id})
                    </span>
                  )}
                </div>
              </div>

              {/* New Checkout Flag Card */}
              <div className={`feature-card ${newCheckout ? 'enabled' : 'disabled'}`}>
                <div className="feature-card-header">
                  <div className="feature-card-title">
                    <Sparkles size={18} />
                    <code>new-checkout</code>
                  </div>
                  <span className={`status-badge ${newCheckout ? 'on' : 'off'}`}>
                    {newCheckout ? 'ENABLED (ON)' : 'DISABLED (OFF)'}
                  </span>
                </div>
                <p className="feature-card-desc">
                  Switches cart checkout UI between Classic Order Summary and ✨ Express 1-Click Checkout.
                </p>
                <div className="feature-effect">
                  <strong>Current Effect:</strong> {newCheckout ? '✨ New Express Checkout' : '📦 Classic Standard Checkout'}
                  {newCheckoutFlag && (
                    <span>
                      {' '}
                      · Rollout: {newCheckoutFlag.rolloutPercentage ?? 0}% (for {newCheckoutFlag.evaluatedForUser || user.id})
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Demo Instructions */}
          <div className="demo-guide-box">
            <div className="guide-title">
              <HelpCircle size={16} />
              <span>How to test percentage-based rollout:</span>
            </div>
            <ol className="guide-steps">
              <li>Configure a flag rollout percentage in the Rollout Platform Dashboard.</li>
              <li>Register and sign in with different DemoStore accounts.</li>
              <li>Each account automatically evaluates flags using its immutable database user ID.</li>
              <li>Click <strong>[Refresh Features]</strong> or wait for the 5-second poll to see updates!</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};
