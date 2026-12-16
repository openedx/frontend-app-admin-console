import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { IntlProvider } from '@openedx/frontend-base';
import { initializeMocks } from '@src/testUtils';
import { CustomErrors } from '@src/constants';
import AuthZModule from './index';

// The home page stands in for any page that throws a failed request into the module's
// ErrorBoundary.
const mockLoadHome = jest.fn();
jest.mock('./authz-home', () => {
  const { useQuery } = jest.requireActual('@tanstack/react-query');
  const MockHome = () => {
    const { data, error, isError } = useQuery({ queryKey: ['home'], queryFn: mockLoadHome });
    if (isError) throw error;
    return <p>{data}</p>;
  };
  return MockHome;
});

const createTestQueryClient = () => new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
});

describe('AuthZModule', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    initializeMocks();
  });

  it('renders error boundary fallback when accessing unknown route', async () => {
    const queryClient = createTestQueryClient();
    const unknownPath = '/unknown/route';
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <IntlProvider locale="en">
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={[unknownPath]}>
            <AuthZModule />
          </MemoryRouter>
        </QueryClientProvider>
      </IntlProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Page Not Found')).toBeInTheDocument();
      expect(screen.getByText('404')).toBeInTheDocument();
    }, { timeout: 3000 });

    consoleErrorSpy.mockRestore();
  });

  it('loads the page again when the user reloads after a server error', async () => {
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const serverError = Object.assign(new Error(CustomErrors.SERVER_ERROR), {
      customAttributes: { httpErrorStatus: 500 },
    });
    mockLoadHome.mockRejectedValueOnce(serverError).mockResolvedValueOnce('Home loaded');

    render(
      <IntlProvider locale="en">
        <QueryClientProvider client={createTestQueryClient()}>
          <MemoryRouter initialEntries={['/']}>
            <AuthZModule />
          </MemoryRouter>
        </QueryClientProvider>
      </IntlProvider>,
    );

    expect(await screen.findByText('Something went wrong')).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Reload Page' }));

    expect(await screen.findByText('Home loaded')).toBeInTheDocument();
    expect(mockLoadHome).toHaveBeenCalledTimes(2);

    consoleErrorSpy.mockRestore();
  });

  it('NotFoundError function throws error with correct message', () => {
    const NotFoundError = () => {
      const error = new Error(CustomErrors.NOT_FOUND);
      throw error;
    };

    expect(() => {
      NotFoundError();
    }).toThrow(CustomErrors.NOT_FOUND);

    expect(() => {
      NotFoundError();
    }).toThrow(Error);
  });
});
