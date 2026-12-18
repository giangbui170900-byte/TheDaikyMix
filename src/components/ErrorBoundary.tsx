import React from 'react';

interface ErrorBoundaryState {
  error: Error | null;
}

export default class ErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {error: null};
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {error};
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-[#FFFFFF] text-[#0F172A] p-6 flex items-center justify-center">
          <div className="max-w-lg w-full border border-[#DC2626]/30 bg-[#DC2626]/5 rounded-lg p-5 space-y-2">
            <div className="text-sm font-bold text-[#DC2626]">
              Ứng dụng gặp lỗi hiển thị
            </div>
            <div className="text-xs font-mono text-[#0F172A]/80 break-words">
              {this.state.error.message || String(this.state.error)}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-2 px-3 py-1.5 rounded-md bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
