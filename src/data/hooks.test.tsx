import { act } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { getAuthenticatedHttpClient } from '@openedx/frontend-base';
import { createQueryClientWrapper, mockHttpClient } from '@src/testUtils';
import { useUserAccount } from './hooks';

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  getAuthenticatedHttpClient: jest.fn(),
}));

const createWrapper = createQueryClientWrapper;

const mockUserAccountData = {
  username: 'john.doe',
  bio: 'Software Developer',
  accountPrivacy: 'public',
  country: 'US',
  dateJoined: '2023-01-15T10:30:00Z',
  levelOfEducation: 'bachelor',
  timeZone: 'America/New_York',
  profileImage: {
    hasImage: true,
    imageUrlFull: 'https://example.com/profile_full.jpg',
    imageUrlLarge: 'https://example.com/profile_large.jpg',
    imageUrlMedium: 'https://example.com/profile_medium.jpg',
    imageUrlSmall: 'https://example.com/profile_small.jpg',
  },
  courseCertificates: null,
  languageProficiencies: [],
  socialLinks: [],
};

const mockEmptyUserData = {
  username: 'jane.smith',
  bio: null,
  accountPrivacy: 'private',
  country: null,
  dateJoined: '2023-06-20T14:15:00Z',
  levelOfEducation: null,
  timeZone: null,
  profileImage: {
    hasImage: false,
    imageUrlFull: '',
    imageUrlLarge: '',
    imageUrlMedium: '',
    imageUrlSmall: '',
  },
  courseCertificates: null,
  languageProficiencies: [],
  socialLinks: [],
};

describe('useUserAccount', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('fetches user account data successfully', async () => {
    mockHttpClient().mockReturnValue({
      get: jest.fn().mockResolvedValueOnce({ data: mockUserAccountData }),
    });

    const { result } = renderHook(() => useUserAccount('john.doe'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(getAuthenticatedHttpClient).toHaveBeenCalled();
    expect(result.current.data).toEqual(mockUserAccountData);
    expect(result.current.data?.username).toBe('john.doe');
  });

  it('handles user account data with minimal information', async () => {
    mockHttpClient().mockReturnValue({
      get: jest.fn().mockResolvedValueOnce({ data: mockEmptyUserData }),
    });

    const { result } = renderHook(() => useUserAccount('jane.smith'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.username).toBe('jane.smith');
    expect(result.current.data?.bio).toBeNull();
    expect(result.current.data?.country).toBeNull();
  });

  it('handles API error gracefully', async () => {
    const mockError = new Error('User not found');
    mockHttpClient().mockReturnValue({
      get: jest.fn().mockRejectedValueOnce(mockError),
    });

    const { result } = renderHook(() => useUserAccount('nonexistent.user'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toEqual(mockError);
    expect(result.current.data).toBeUndefined();
  });

  it('does not refetch on window focus', async () => {
    const mockGet = jest.fn().mockResolvedValueOnce({ data: mockUserAccountData });
    mockHttpClient().mockReturnValue({
      get: mockGet,
    });

    const { result } = renderHook(() => useUserAccount('john.doe'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    act(() => {
      window.dispatchEvent(new Event('focus'));
    });

    expect(mockGet).toHaveBeenCalledTimes(1);
  });

  it('updates data when username changes', async () => {
    const mockGet = jest.fn()
      .mockResolvedValueOnce({ data: mockUserAccountData })
      .mockResolvedValueOnce({ data: mockEmptyUserData });

    mockHttpClient().mockReturnValue({
      get: mockGet,
    });

    const { result, rerender } = renderHook(
      ({ username }) => useUserAccount(username),
      {
        wrapper: createWrapper(),
        initialProps: { username: 'john.doe' },
      },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.username).toBe('john.doe');

    rerender({ username: 'jane.smith' });

    await waitFor(() => expect(result.current.data?.username).toBe('jane.smith'));
    expect(mockGet).toHaveBeenCalledTimes(2);
  });
});
