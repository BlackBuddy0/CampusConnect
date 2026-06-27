import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div style={{
          padding: '40px',
          margin: '24px',
          background: 'rgba(255, 255, 255, 0.03)',
          backdropFilter: 'blur(16px)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: '16px',
          textAlign: 'center',
          color: 'var(--text-primary)',
          boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.05)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px'
        }}>
          <span style={{ fontSize: '48px', display: 'block', marginBottom: '8px' }}>⚠️</span>
          <h2 style={{ fontSize: '20px', fontWeight: '700', margin: 0 }}>Something went wrong</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', maxWidth: '400px', margin: '0 auto', lineHeight: '1.5' }}>
            We encountered an unexpected error while loading this section.
          </p>
          {this.state.error && (
            <details style={{ 
              whiteSpace: 'pre-wrap', 
              fontSize: '11px', 
              textAlign: 'left', 
              background: 'rgba(0,0,0,0.2)', 
              padding: '10px', 
              borderRadius: '8px', 
              color: 'var(--ci-error, #ef4444)',
              width: '100%',
              maxWidth: '450px',
              border: '1px solid var(--border-color)',
              marginTop: '8px'
            }}>
              <summary style={{ cursor: 'pointer', fontWeight: 'bold' }}>Error details</summary>
              {this.state.error.toString()}
            </details>
          )}
          <button 
            onClick={() => this.setState({ hasError: false, error: null })}
            className="btn-secondary"
            style={{ padding: '8px 16px', fontSize: '13px', marginTop: '12px', cursor: 'pointer' }}
          >
            Retry Loading
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
