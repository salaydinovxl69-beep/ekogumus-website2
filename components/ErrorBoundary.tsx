import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        // стили — прямо здесь: экран ошибки не должен зависеть от загрузки CSS
        <div style={{ minHeight: '100vh', display: 'grid', placeContent: 'center', gap: 16, padding: 32, textAlign: 'center' }}>
          <h1 style={{ fontSize: 26, margin: 0 }}>Что-то пошло не так</h1>
          <p style={{ margin: 0 }}>Произошла ошибка при загрузке приложения.</p>
          <button
            onClick={() => window.location.reload()}
            style={{ justifySelf: 'center', padding: '12px 22px', border: 0, borderRadius: 12, background: '#FFD41F', color: '#10281A', font: 'inherit', fontWeight: 600 }}
          >
            Перезагрузить страницу
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}