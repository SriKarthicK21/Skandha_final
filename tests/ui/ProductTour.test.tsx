// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ProductTour, TOUR_STEPS, hasCompletedTour, markTourCompleted, TOUR_STORAGE_KEY } from '../../src/components/guidance/ProductTour';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('ProductTour', () => {
  it('shows step 1 of N as an accessible dialog and moves forward and back', () => {
    render(<ProductTour open onClose={() => {}} />);
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText(`Step 1 of ${TOUR_STEPS.length}`)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(screen.getByText(`Step 2 of ${TOUR_STEPS.length}`)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /back/i }));
    expect(screen.getByText(`Step 1 of ${TOUR_STEPS.length}`)).toBeTruthy();
  });

  it('closes on Escape without marking it finished, and Finish on the last step reports completion', () => {
    const onClose = vi.fn();
    render(<ProductTour open onClose={onClose} />);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledWith(false);
    cleanup();
    const onClose2 = vi.fn();
    render(<ProductTour open onClose={onClose2} steps={[{ title: 'Only', body: 'x' }]} />);
    fireEvent.click(screen.getByRole('button', { name: /finish/i }));
    expect(onClose2).toHaveBeenCalledWith(true);
  });

  it('falls back to a centred card when the target is not on screen', () => {
    render(<ProductTour open onClose={() => {}} steps={[{ target: 'missing', title: 'T', body: 'B' }]} />);
    expect(screen.getByText(/open the menu/i)).toBeTruthy();
  });

  it('remembers completion', () => {
    expect(hasCompletedTour()).toBe(false);
    markTourCompleted();
    expect(localStorage.getItem(TOUR_STORAGE_KEY)).toBe('true');
    expect(hasCompletedTour()).toBe(true);
  });
});
