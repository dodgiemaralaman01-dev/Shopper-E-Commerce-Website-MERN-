import { render, screen, waitFor } from '@testing-library/react';
import NewCollections from './NewCollections/NewCollections';
import Popular from './Popular/Popular';

jest.mock('./Item/Item', () => () => null);

afterEach(() => {
  jest.restoreAllMocks();
});

test('shows a backend message when new collections cannot be fetched', async () => {
  jest.spyOn(global, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

  render(<NewCollections />);

  expect(
    await screen.findByRole('alert'),
  ).toHaveTextContent('Make sure the backend is running on port 4000');
});

test('shows a backend message when popular products cannot be fetched', async () => {
  jest.spyOn(global, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

  render(<Popular />);

  await waitFor(() => {
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Make sure the backend is running on port 4000',
    );
  });
});
