import { Account, Client, Databases } from 'appwrite';
import { mockAccount, mockDatabases, guest } from './localMock';

const project = import.meta.env.VITE_APPWRITE_PROJECT_ID;
export const localStorageMode =
  import.meta.env.VITE_USE_LOCAL_MOCK === 'true' ||
  !project ||
  project === 'fang-ai';

const client = localStorageMode
  ? null
  : new Client()
      .setProject(project)
      .setEndpoint(
        import.meta.env.VITE_APPWRITE_ENDPOINT ||
          'https://cloud.appwrite.io/v1',
      );

export const account = client ? new Account(client) : mockAccount;
export const databases = client ? new Databases(client) : mockDatabases;

export async function getChatUser() {
  try {
    return await account.get();
  } catch (error) {
    if (localStorageMode) return guest;
    throw error;
  }
}
