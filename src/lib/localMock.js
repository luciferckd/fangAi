// Keep the existing keys so upgrading FangAI preserves local profiles and chats.
export const guest = { $id: 'local-guest', name: 'Guest', guest: true };

function read(key, fallback = []) {
  const value = localStorage.getItem(key);
  return value ? JSON.parse(value) : fallback;
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function profile({ $id, email, name }) {
  return { $id, email, name };
}

async function passwordVerifier(password, salt) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bytes = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      iterations: 600000,
      salt: encoder.encode(salt),
    },
    key,
    256,
  );
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}

export const mockAccount = {
  async create($id, email, password, name) {
    const users = read('fang_users');
    if (
      users.some((user) => user.email.toLowerCase() === email.toLowerCase())
    ) {
      throw new Error(
        'A profile with this email already exists in this browser.',
      );
    }
    const salt = crypto.randomUUID();
    const user = {
      $id,
      email,
      name: name.trim() || email.split('@')[0],
      salt,
      verifier: await passwordVerifier(password, salt),
    };
    write('fang_users', [...users, user]);
    return profile(user);
  },

  async createEmailPasswordSession(email, password) {
    const users = read('fang_users');
    const user = users.find(
      (entry) => entry.email.toLowerCase() === email.toLowerCase(),
    );
    if (
      !user ||
      (user.salt
        ? user.verifier !== (await passwordVerifier(password, user.salt))
        : user.password !== password)
    ) {
      throw new Error(
        'Check your email and password or create a profile on this device.',
      );
    }
    // Upgrade old demo profiles on their next successful sign-in.
    if (!user.salt) {
      user.salt = crypto.randomUUID();
      user.verifier = await passwordVerifier(password, user.salt);
      delete user.password;
      write('fang_users', users);
    }
    write('fang_session', { user: profile(user) });
  },

  async get() {
    const session = read('fang_session', null);
    if (!session?.user) throw new Error('Sign in to continue.');
    return session.user;
  },

  async deleteSession() {
    localStorage.removeItem('fang_session');
  },
};

function currentUserId() {
  return read('fang_session', null)?.user?.$id ?? guest.$id;
}

function getOwnedConversation(id) {
  const owner = currentUserId();
  const conversation = read('fang_conversations').find(
    (item) => item.$id === id && item.user_id === owner,
  );
  if (!conversation)
    throw new Error('This chat is unavailable in your current profile.');
  return conversation;
}

export const mockDatabases = {
  async listDocuments() {
    const owner = currentUserId();
    const documents = read('fang_conversations')
      .filter((item) => item.user_id === owner)
      .sort((a, b) => b.$createdAt.localeCompare(a.$createdAt));
    return { documents, total: documents.length };
  },

  async getDocument(database, collection, id) {
    const conversation = getOwnedConversation(id);
    const chats = read('fang_chats').filter((chat) => chat.conversation === id);
    return { ...conversation, chats };
  },

  async createDocument(database, collection, $id, data) {
    const document = { ...data, $id, $createdAt: new Date().toISOString() };
    if (collection === 'conversation') {
      if (data.user_id !== currentUserId())
        throw new Error('Your profile changed. Reload and try again.');
      write('fang_conversations', [document, ...read('fang_conversations')]);
    } else if (collection === 'chats') {
      getOwnedConversation(data.conversation);
      write('fang_chats', [...read('fang_chats'), document]);
    }
    return document;
  },

  async deleteDocument(database, collection, id) {
    getOwnedConversation(id);
    write(
      'fang_chats',
      read('fang_chats').filter((chat) => chat.conversation !== id),
    );
    write(
      'fang_conversations',
      read('fang_conversations').filter((item) => item.$id !== id),
    );
  },
};
