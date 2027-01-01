"use client";

import { Component, type ReactNode } from "react";
import { ErrorState } from "@/components/ui/states";

type State = { failed: false } | { failed: true };

export class PostCardBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    console.error("Failed to render a feed post", error);
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="card">
          <ErrorState message="This post couldn't be displayed. Other posts are still available." />
        </div>
      );
    }

    return this.props.children;
  }
}
