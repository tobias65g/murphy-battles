import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  errorMessage: string | null;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { errorMessage: null };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const message =
      error instanceof Error ? error.message : String(error || 'Nieznany błąd aplikacji');
    return { errorMessage: message };
  }

  render() {
    if (this.state.errorMessage) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            backgroundColor: '#f3f5f8',
            fontFamily: 'system-ui, sans-serif',
            color: '#0f172a',
          }}
        >
          <div
            style={{
              maxWidth: '460px',
              width: '100%',
              backgroundColor: '#ffffff',
              border: '2px solid #0f172a',
              borderRadius: '16px',
              padding: '24px',
              boxShadow: '4px 4px 0px #0f172a',
            }}
          >
            <h1 style={{ fontSize: '20px', fontWeight: 900, margin: '0 0 8px' }}>
              Coś poszło nie tak podczas ładowania gry
            </h1>
            <p style={{ fontSize: '13px', color: '#475569', margin: '0 0 12px', lineHeight: 1.5 }}>
              Kliknij „Odśwież stronę”. Jeśli problem wraca, wyczyść uszkodzony zapis lokalny (konta na serwerze zostaną nietknięte).
            </p>
            <pre
              style={{
                fontSize: '11px',
                backgroundColor: '#f8fafc',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                padding: '10px',
                overflowX: 'auto',
                whiteSpace: 'pre-wrap',
                margin: '0 0 16px',
                color: '#b91c1c',
              }}
            >
              {this.state.errorMessage}
            </pre>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => window.location.reload()}
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '2px solid #0f172a',
                  backgroundColor: '#1d4ed8',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                Odśwież stronę
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    window.localStorage.removeItem('bitwa_w_zeszycie_save_v3');
                  } catch {
                    // ignore
                  }
                  window.location.reload();
                }}
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '2px solid #0f172a',
                  backgroundColor: '#fef08a',
                  color: '#0f172a',
                  fontWeight: 800,
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                Resetuj lokalny zapis
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
