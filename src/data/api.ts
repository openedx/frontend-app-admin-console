import { camelCaseObject, getAuthenticatedHttpClient } from '@openedx/frontend-base';
import { getApiUrl } from './utils';
import { UserAccount } from './types';

export const getUserAccount = async (username?: string): Promise<UserAccount> => {
  const url = new URL(getApiUrl(`/api/user/v1/accounts/${username}`));
  const { data } = await getAuthenticatedHttpClient().get(url);
  return camelCaseObject(data);
};
