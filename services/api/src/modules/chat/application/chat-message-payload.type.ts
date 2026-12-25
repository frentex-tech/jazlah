/**
 * A message as JSON for one user (chat.md §3.2): the REST answer and the `chat.message`
 * socket payload, so both are the same body (ChatMessageResponseDto documents it).
 */
export type ChatMessagePayload = {
  id: string;
  conversationId: string;
  clientMessageId: string;
  senderId: string;
  sentByMe: boolean;
  type: 'text' | 'image';
  body: string | null;
  image: {
    url: string;
    expiresAt: string | null;
    contentType: string | null;
  } | null;
  readAt: string | null;
  createdAt: string;
};
