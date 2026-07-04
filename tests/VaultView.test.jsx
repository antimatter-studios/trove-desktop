import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';

// Mock the Tauri bridge. `open_vault` returns a fixed entry set; `get_field`
// returns per-(id,field) secrets so we can assert reveal/copy behavior.
const ENTRIES = [
  {
    id: 'e1',
    title: 'postgres',
    username: 'app',
    url: 'postgres://db.prod',
    display_path: 'Infra/prod/postgres',
    attachment_names: [],
  },
  {
    id: 'e2',
    title: 'github',
    username: 'octocat',
    url: 'https://github.com',
    display_path: 'Personal/github',
    attachment_names: ['id_ed25519'],
  },
];

const FIELDS = {
  'e1:Password': 'pg-secret',
  'e1:UserName': 'app',
  'e1:URL': 'postgres://db.prod',
};

const invoke = vi.fn(async (cmd, args) => {
  if (cmd === 'open_vault') return ENTRIES;
  if (cmd === 'get_field') return FIELDS[`${args.id}:${args.field}`] ?? null;
  if (cmd === 'lock_vault') return null;
  throw new Error(`unexpected command ${cmd}`);
});

vi.mock('@tauri-apps/api/core', () => ({ invoke: (...a) => invoke(...a) }));
vi.mock('@tauri-apps/plugin-dialog', () => ({ open: vi.fn().mockResolvedValue(null) }));

import App from '../src/App';
import { useVault } from '../src/store/vault';

async function unlock() {
  await useVault.getState().unlock('/tmp/v.kdbx', 'pw');
}

describe('VaultView', () => {
  beforeEach(() => {
    invoke.mockClear();
    // Reset store to locked between tests.
    useVault.setState({ locked: true, entries: [], selectedId: null, group: '__all', query: '' });
  });

  it('renders the three panes with the group tree and entry list once unlocked', async () => {
    await unlock();
    render(<App />);
    // Group tree (scoped to the sidebar nav) shows Infra and Personal.
    const sidebar = screen.getByRole('navigation');
    expect(within(sidebar).getByRole('button', { name: /Infra/ })).toBeInTheDocument();
    expect(within(sidebar).getByRole('button', { name: /Personal/ })).toBeInTheDocument();
    // Both entries appear in the list.
    const list = screen.getByRole('listbox');
    expect(within(list).getByText('postgres')).toBeInTheDocument();
    expect(within(list).getByText('github')).toBeInTheDocument();
  });

  it('filters the list by search query', async () => {
    await unlock();
    render(<App />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'github' } });
    const list = screen.getByRole('listbox');
    expect(within(list).queryByText('postgres')).not.toBeInTheDocument();
    expect(within(list).getByText('github')).toBeInTheDocument();
  });

  it('reveals a password only on demand via get_field', async () => {
    await unlock();
    useVault.setState({ selectedId: 'e1' });
    render(<App />);

    // Password is masked and get_field has NOT been called for it yet.
    expect(invoke).not.toHaveBeenCalledWith('get_field', { id: 'e1', field: 'Password' });

    // Click reveal → get_field fetches, value appears.
    const revealBtn = screen.getByRole('button', { name: /^Reveal$/ });
    fireEvent.click(revealBtn);
    await waitFor(() => expect(screen.getByText('pg-secret')).toBeInTheDocument());
    expect(invoke).toHaveBeenCalledWith('get_field', { id: 'e1', field: 'Password' });
  });

  it('narrows to a group when its tree row is clicked', async () => {
    await unlock();
    render(<App />);
    const sidebar = screen.getByRole('navigation');
    fireEvent.click(within(sidebar).getByRole('button', { name: /Personal/ }));
    const list = screen.getByRole('listbox');
    expect(within(list).queryByText('postgres')).not.toBeInTheDocument();
    expect(within(list).getByText('github')).toBeInTheDocument();
  });
});
