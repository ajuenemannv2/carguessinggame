import React, { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  fallback?: ReactNode;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * ErrorBoundary Component
 * 
 * This component catches JavaScript errors anywhere in its child component tree,
 * logs those errors, and displays a fallback UI instead of the component tree that crashed.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    // Update state so the next render will show the fallback UI
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // Log the error to an error reporting service
    console.error('Error caught by ErrorBoundary:', error, errorInfo);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      // You can render any custom fallback UI
      return this.props.fallback || (
        <div className="p-8 text-center border-6 border-brutal-red bg-brutal-white shadow-brutal">
          <h2 className="text-2xl font-bold text-brutal-red mb-4 font-mono uppercase">SOMETHING WENT WRONG.</h2>
          <p className="text-brutal-black mb-2 font-mono font-bold uppercase">THE APPLICATION ENCOUNTERED AN ERROR.</p>
          <p className="text-brutal-black text-sm mb-4 font-mono font-bold">{this.state.error?.message?.toUpperCase()}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-brutal-black text-brutal-white border-6 border-brutal-black shadow-brutal hover:shadow-brutal-lg hover:-translate-x-1 hover:-translate-y-1 active:translate-x-0 active:translate-y-0 active:shadow-brutal font-mono font-bold uppercase transition-all duration-100"
          >
            RELOAD PAGE
          </button>
        </div>
      );
    }

    return this.props.children;
  }
} 