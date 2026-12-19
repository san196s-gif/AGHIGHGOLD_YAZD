import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'An unexpected rendering error occurred.' };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0A0A0C] text-[#F5EFE6] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#131317] border border-[#F5EFE6]/12 rounded-lg p-8 space-y-5 text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#9E2A2B]/20 border border-[#9E2A2B]/40 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-[#E58D8D]" />
            </div>
            <h1 className="font-serif-display text-3xl">Something interrupted this view</h1>
            <p className="text-xs text-[#A69F95] font-mono break-words leading-relaxed max-h-32 overflow-y-auto">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded bg-[#C9A96E] text-[#0A0A0C] hover:bg-[#DCC08C] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retry View</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
