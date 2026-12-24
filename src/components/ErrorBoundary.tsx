import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'خطای غیرمنتظره در بارگذاری محیط سه‌بعدی رخ داد.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Refinery 3D viewport error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          role="alert"
          className="flex h-screen w-screen items-center justify-center bg-[#080f1a] p-6 text-center text-slate-200"
        >
          <div className="max-w-md rounded-xl border border-white/15 bg-[#0f1723] p-6 shadow-2xl">
            <h1 className="text-lg font-bold text-white">
              خطا در اجرای موتور سه‌بعدی
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer transition-colors"
            >
              بارگذاری مجدد صفحه
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
