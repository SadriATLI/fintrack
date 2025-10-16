import { render, screen } from '@testing-library/react';
import HomePage from '../src/pages/index';

describe('Home', () => {
  it('renders welcome text', () => {
    render(<HomePage />);
    expect(screen.getByText(/Welcome to FinTrack/i)).toBeInTheDocument();
  });
});
