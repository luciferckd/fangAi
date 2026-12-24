import { Query } from 'appwrite';
import { databases } from './appwrite';
import generateID from '../utils/generateID';

const database = import.meta.env.VITE_APPWRITE_DATABASE_ID;

export async function listConversations(userId) {
  const { documents } = await databases.listDocuments(
    database,
    'conversation',
    [
      Query.select(['$id', 'title']),
      Query.orderDesc('$createdAt'),
      Query.equal('user_id', userId),
      Query.limit(100),
    ],
  );
  return documents;
}

export function loadConversation(id) {
  return databases.getDocument(database, 'conversation', id, [
    Query.select(['*', 'chats.*']),
  ]);
}

export function deleteConversation(id) {
  return databases.deleteDocument(database, 'conversation', id);
}

export async function saveTurn({ conversationId, userId, prompt, answer }) {
  let id = conversationId;
  if (!id) {
    const text = prompt.trim().replace(/\s+/g, ' ');
    const conversation = await databases.createDocument(
      database,
      'conversation',
      generateID(),
      {
        title: text.length > 48 ? text.slice(0, 47).trimEnd() + '…' : text,
        user_id: userId,
      },
    );
    id = conversation.$id;
  }
  try {
    await databases.createDocument(database, 'chats', generateID(), {
      user_prompt: prompt,
      ai_response: answer,
      conversation: id,
    });
    return id;
  } catch (error) {
    // Undo only the empty conversation created by this request.
    if (!conversationId) await deleteConversation(id);
    throw error;
  }
}
