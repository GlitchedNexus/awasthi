import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';

import HomePage from './page';

describe('HomePage', () => {
  it('shows the app name as the main heading', () => {
    render(<HomePage />);

    expect(screen.getByRole('heading', { level: 1, name: 'Sharded' })).toBeInTheDocument();
  });
});
