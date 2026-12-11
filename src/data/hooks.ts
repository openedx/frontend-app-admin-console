import { useQuery } from '@tanstack/react-query';
import { appId } from '@src/constants';
import { getUserAccount } from './api';

const adminConsoleQueryKeys = {
  all: [appId] as const,
  userAccount: (username?: string) => [...adminConsoleQueryKeys.all, 'userAccount', username] as const,
};

export const useUserAccount = (username?: string) => useQuery({
  queryKey: adminConsoleQueryKeys.userAccount(username),
  queryFn: async () => getUserAccount(username),
  retry: false,
  enabled: !!username,
  refetchOnWindowFocus: false,
});
