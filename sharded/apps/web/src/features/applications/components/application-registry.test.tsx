import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it } from 'vite-plus/test';

import { ApplicationRegistry } from './application-registry';
afterEach(cleanup);

it('combines filters and clears an empty search', async () => {
  const user = userEvent.setup();
  render(<ApplicationRegistry />);
  await user.click(screen.getByRole('combobox', { name: 'Team' }));
  await user.click(await screen.findByRole('option', { name: 'Platform' }));
  await user.click(screen.getByRole('combobox', { name: 'Status' }));
  await user.click(await screen.findByRole('option', { name: 'Approved' }));
  expect(screen.getByRole('status')).toHaveTextContent('1 application');
  await user.type(screen.getByRole('searchbox'), 'relay');
  expect(screen.getByText('No applications match your filters.')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(screen.getByRole('searchbox')).toHaveValue('');
  expect(screen.getByRole('button', { name: 'Relay' })).toBeVisible();
});

it('keeps a search across views', async () => {
  const user = userEvent.setup();
  render(<ApplicationRegistry />);
  await user.type(screen.getByRole('searchbox'), 'ATLAS-GATEWAY');
  await user.click(screen.getByRole('button', { name: 'Open navigation' }));
  await user.click(screen.getByRole('button', { name: 'Activity' }));
  expect(screen.getByRole('table', { name: 'Application activity' })).toBeVisible();
  expect(screen.getByRole('row', { name: /Atlas Gateway/ })).toHaveTextContent('5m ago');
  await user.click(screen.getByRole('button', { name: 'Overview' }));
  expect(screen.getByRole('table', { name: 'Applications' })).toBeVisible();
  expect(screen.getAllByRole('row')).toHaveLength(2);
  expect(screen.getByRole('status')).toHaveTextContent('1 application');
});

it('opens the sidebar and returns focus to the menu on Escape', async () => {
  const user = userEvent.setup();
  render(<ApplicationRegistry />);
  expect(screen.getByText('Sharded')).toBeVisible();
  const menu = screen.getByRole('button', { name: 'Open navigation' });
  expect(menu).toHaveAttribute('aria-expanded', 'false');
  await user.click(menu);
  expect(screen.getByRole('navigation')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Overview' })).toHaveAttribute('aria-current', 'page');
  await user.keyboard('{Escape}');
  expect(menu).toHaveAttribute('aria-expanded', 'false');
  expect(menu).toHaveFocus();
});
