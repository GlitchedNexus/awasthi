import { applications } from '@/features/applications/assets/applications';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vite-plus/test';

import { ApplicationTable } from './application-entry';

it('opens and closes application details', async () => {
  const user = userEvent.setup();
  render(<ApplicationTable rows={applications} />);
  expect(screen.getByRole('table', { name: 'Applications' })).toBeVisible();
  expect(screen.getByRole('row', { name: /Atlas Gateway/ })).toHaveTextContent('Platform');
  await user.click(screen.getByRole('button', { name: 'Atlas Gateway' }));
  expect(await screen.findByRole('dialog', { name: 'Atlas Gateway' })).toHaveTextContent(
    'atlas-gateway',
  );
  await user.click(screen.getByRole('button', { name: 'Close details' }));
  expect(screen.queryByRole('dialog')).toBeNull();
});
