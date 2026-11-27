import React from 'react';
import { afterEach, describe, it, expect } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { Button } from '../../src/components/ui/button';
import { ErrorNotice } from '../../src/components/Feedback';
afterEach(cleanup);
describe('accessible feedback', () => {
  it('exposes failed operations as alerts', () => {
    render(<ErrorNotice message="Nemate pristup" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Nemate pristup');
  });
  it('disables pending operations', () => {
    render(<Button disabled>Predaj rad</Button>);
    expect(screen.getByRole('button', { name: 'Predaj rad' })).toBeDisabled();
  });
});
