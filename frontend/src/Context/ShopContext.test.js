import React, { useContext } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import ShopContextProvider, { ShopContext } from './ShopContext';

const CartStatus = () => {
  const { cartItems, cartLoadError } = useContext(ShopContext);

  return (
    <>
      <p role="alert">{cartLoadError}</p>
      <p>Saved quantity: {cartItems[5]}</p>
    </>
  );
};

afterEach(() => {
  localStorage.clear();
  jest.restoreAllMocks();
});

test('handles a failed saved-cart request and keeps the local cart', async () => {
  localStorage.setItem('auth-token', 'test-token');
  localStorage.setItem('shop-cart', JSON.stringify({ 5: 2 }));
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(global, 'fetch').mockImplementation((url) => {
    if (url.endsWith('/getcart')) {
      return Promise.reject(new TypeError('Failed to fetch'));
    }

    return Promise.resolve({
      ok: true,
      json: () => Promise.resolve([]),
    });
  });

  render(
    <ShopContextProvider>
      <CartStatus />
    </ShopContextProvider>,
  );

  await waitFor(() => {
    expect(screen.getByRole('alert')).toHaveTextContent('Failed to fetch');
  });
  expect(screen.getByText('Saved quantity: 2')).toBeInTheDocument();
});
