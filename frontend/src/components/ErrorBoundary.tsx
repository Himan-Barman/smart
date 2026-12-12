import React from "react";
import { ErrorState } from "./ui";

export default class ErrorBoundary extends React.Component<
  React.PropsWithChildren,
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("Campus view failed", error, info.componentStack);
  }
  render() {
    return this.state.failed ? (
      <ErrorState
        title="This page couldn't open"
        description="Reload the page to try again. Your saved records are unchanged."
        onRetry={() => window.location.reload()}
      />
    ) : (
      this.props.children
    );
  }
}
