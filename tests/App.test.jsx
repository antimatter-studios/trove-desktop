import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

// The Tauri bridges (`invoke`, dialog `open`) have no implementation under
// happy-dom, so stub them before importing the component tree.
vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn().mockResolvedValue([]) }));
vi.mock('@tauri-apps/plugin-dialog', () => ({ open: vi.fn().mockResolvedValue(null) }));

import App from '../src/App';

describe('App', () => {
  it('shows the unlock screen while locked', () => {
    render(<App />);
    expect(
      screen.getByRole('heading', { name: /unlock your vault/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^unlock$/i })).toBeInTheDocument();
  });
});
