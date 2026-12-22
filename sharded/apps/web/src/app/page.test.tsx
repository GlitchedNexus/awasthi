import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';

import HomePage from './page';

describe('HomePage', () => {
  it('shows the applications heading in the main content', () => {
    render(<HomePage />);

    expect(screen.getByRole('main')).toContainElement(
      screen.getByRole('heading', { level: 1, name: 'Applications' }),
    );
  });
});
