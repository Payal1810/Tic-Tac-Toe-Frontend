
 interface BaseMessage {
  roomId: string;
  senderId: string;
  content: string;
}

export interface Message extends BaseMessage {
  id: number;
  createdAt: string;
}

export type SendMessageRequest = BaseMessage;