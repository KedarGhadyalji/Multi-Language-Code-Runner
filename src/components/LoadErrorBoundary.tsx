"use client";

import { Component, type ReactNode } from "react";

interface Props {
  what: string;
  children: ReactNode;
}

// Convex queries throw into React when they fail (for example while signed out or offline),
// so pages that load data need a boundary or they would go blank.
export default class LoadErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error(`Could not load ${this.props.what}:`, error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="max-w-md rounded-lg border border-danger p-6">
        <p className="font-semibold text-danger">We couldn&apos;t load {this.props.what}.</p>
        <p className="mt-1 leading-7 text-muted">Check your connection and try again.</p>
        <button
          onClick={() => this.setState({ failed: false })}
          className="btn btn-primary mt-4"
        >
          Try again
        </button>
      </div>
    );
  }
}
