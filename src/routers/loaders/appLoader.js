import { redirect } from 'react-router-dom';
import { getChatUser } from '../../lib/appwrite';
import { listConversations, loadConversation } from '../../lib/conversations';

export default async function appLoader({ params }) {
  const user = await getChatUser().catch(() => null);
  if (!user) return redirect('/login');

  const [conversations, conversation] = await Promise.all([
    listConversations(user.$id),
    params.conversationId ? loadConversation(params.conversationId) : null,
  ]);
  if (conversation && conversation.user_id !== user.$id) {
    throw new Error('This conversation belongs to a different profile.');
  }
  return { user, conversations, conversation };
}
