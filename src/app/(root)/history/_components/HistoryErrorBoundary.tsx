"use client";

import { Component, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";

interface Props {
  children: ReactNode;
}

// Convex queries throw into React when they fail (for example while signed out or offline),
// so the history list needs a boundary or the whole page would go blank.
export default class HistoryErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("Run history failed to load:", error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="bg-[#181825] rounded-xl p-8 ring-1 ring-gray-800/50 text-center">
        <AlertTriangle className="size-8 text-red-400 mx-auto mb-3" />
        <p className="text-gray-200 font-medium">We couldn&apos;t load your history.</p>
        <p className="text-sm text-gray-400 mt-1">Check your connection and try again.</p>
        <button
          onClick={() => this.setState({ failed: false })}
          className="mt-4 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors"
        >
          Try again
        </button>
      </div>
    );
  }
}
