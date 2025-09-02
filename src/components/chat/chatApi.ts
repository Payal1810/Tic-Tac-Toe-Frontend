import { Message,SendMessageRequest } from "../types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export const transformMessage = (rawMessage: any): Message => ({
  id: rawMessage.id,
  roomId: rawMessage.room_id,
  senderId: rawMessage.sender_id,
  content: rawMessage.content,
  createdAt: rawMessage.created_at
});

// Pure fetch functions - no error handling (let React Query handle it)
export const fetchMessages = async (roomId: string) => {
  const response = await fetch(`${API_BASE_URL}/tictactoe/chat/${roomId}`);
  const data = await response.json();
  return { response, data };
};

export const sendMessage = async (messageData: SendMessageRequest) => {
  const response = await fetch(`${API_BASE_URL}/tictactoe/chat/${messageData.roomId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      senderId: messageData.senderId,
      content: messageData.content
    }),
  });
  const data = await response.json();
  return { response, data };
};