import React from 'react';
import { StateView } from '../ui/premium/PageLayout';

// Catches a crash inside one page so the menu and header keep working.
// `resetKey` (the current route) clears the error when the user navigates away.
interface Props {
  resetKey: string;
  children: React.ReactNode;
}
interface State {
  error: Error | null;
}

export class ModuleErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[SKANDA] Page failed to render:', error, info.componentStack);
  }

  componentDidUpdate(prev: Props) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  render() {
    if (this.state.error) {
      return (
        <StateView
          state={{
            kind: 'error',
            title: 'This page could not be shown',
            description: 'The rest of SKANDA still works. Try again, or pick another page from the menu.',
            onRetry: () => this.setState({ error: null }),
          }}
        />
      );
    }
    return this.props.children;
  }
}

export default ModuleErrorBoundary;
