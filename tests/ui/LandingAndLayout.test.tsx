// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { LandingPage } from '../../src/components/landing/LandingPage';
import { PageLayout } from '../../src/components/ui/premium/PageLayout';

afterEach(cleanup);

describe('LandingPage', () => {
  it('has one H1 and the two entry actions', () => {
    const start = vi.fn();
    const signIn = vi.fn();
    render(<LandingPage onGetStarted={start} onSignIn={signIn} />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /set up my organisation/i }));
    fireEvent.click(screen.getByRole('button', { name: /already have an account/i }));
    expect(start).toHaveBeenCalledTimes(1);
    expect(signIn).toHaveBeenCalledTimes(1);
  });

  it('shows no invented statistics', () => {
    const { container } = render(<LandingPage onGetStarted={() => {}} onSignIn={() => {}} />);
    expect(container.textContent).not.toMatch(/\d+(\.\d+)?\s?%/);
  });
});

describe('PageLayout', () => {
  it('renders title, breadcrumbs and content when ready', () => {
    render(<PageLayout title="Risk list" breadcrumbs={['Risks & Controls', 'Risk list']}>content</PageLayout>);
    expect(screen.getByRole('heading', { level: 1, name: 'Risk list' })).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeTruthy();
    expect(screen.getByText('content')).toBeTruthy();
  });

  it.each([
    [{ kind: 'loading' as const }, 'status'],
    [{ kind: 'empty' as const, title: 'No risks yet' }, 'status'],
    [{ kind: 'error' as const }, 'alert'],
    [{ kind: 'no-permission' as const }, 'status'],
  ])('renders the %o state instead of content', (state, role) => {
    render(<PageLayout title="X" state={state}>content</PageLayout>);
    expect(screen.queryByText('content')).toBeNull();
    expect(screen.getByRole(role)).toBeTruthy();
  });

  it('error state offers a retry', () => {
    const retry = vi.fn();
    render(<PageLayout title="X" state={{ kind: 'error', onRetry: retry }} />);
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(retry).toHaveBeenCalled();
  });
});
