'use client';
import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSocket } from '../../hook/useSocket'
import {
  fetchMessages,
  sendMessage,
  transformMessage,} from './chatApi'

  import { Message,SendMessageRequest } from '../types';

interface ChatComponentProps {
  roomId: string;
  userId: string;
}

const ChatComponent: React.FC<ChatComponentProps> = ({ roomId, userId }) => {
  const [newMessage, setNewMessage] = useState('');
  const [customError, setCustomError] = useState<string>('');
  const queryClient = useQueryClient();

  // Add Socket.IO connection
  const { isConnected, connectionError, onMessageReceived } = useSocket(roomId, userId);

  // Listen for real-time messages
  useEffect(() => {
    const cleanup = onMessageReceived?.((messageData) => {
      console.log('Received real-time message:', messageData);

      // Transform the real-time message to match our interface
      const newMessage: Message = {
        id: messageData.id,
        roomId: messageData.roomId || messageData.room_id,
        senderId: messageData.senderId || messageData.sender_id,
        content: messageData.content,
        createdAt: messageData.createdAt || messageData.created_at
      };

      // Update React Query cache with real-time message
      queryClient.setQueryData(['messages', roomId], (oldMessages: Message[] = []) => {
        // Check if message already exists (avoid duplicates)
        const exists = oldMessages.some(msg => msg.id === newMessage.id);
        if (exists) return oldMessages;

        return [...oldMessages, newMessage];
      });
    });

    return cleanup;
  }, [onMessageReceived, queryClient, roomId]);

  // Existing useQuery (unchanged)
  const {
    data: messages = [],
    isLoading,
    isError,
    refetch
  } = useQuery({
    queryKey: ['messages', roomId],
    queryFn: async () => {
      const { response, data } = await fetchMessages(roomId);

      if (response.ok && data.success) {
        return data.data.map(transformMessage);
      }

      throw new Error('Failed to fetch messages');
    },
    // onSuccess: (data) => {
    //   console.log(`Loaded ${data.length} messages from database`);
    //   setCustomError('');
    // },
    // onError: (error) => {
    //   console.error('Failed to load messages:', error);
    //   setCustomError('Failed to load messages. Please check if your backend is running.');
    // },
    staleTime: 30000,
    refetchOnWindowFocus: true,
    retry: 3,
  });

  // Existing useMutation (unchanged - still saves to database)
  const {
    mutate: sendMessageMutate,
    isPending: isSending,
  } = useMutation({
    mutationFn: async (messageData: SendMessageRequest) => {
      const { response, data } = await sendMessage(messageData);

      if (response.ok && data.success) {
        return transformMessage(data.data);
      }

      throw new Error('Failed to send message');
    },
    onSuccess: (newMessage) => {
      console.log(`Message saved to database with ID: ${newMessage.id}`);

      // Note: We don't update cache here anymore
      // Real-time message will update cache when received via Socket.IO

      setNewMessage('');
      setCustomError('');
    },
    onError: (error, variables) => {
      console.error('Failed to send message:', error);
      setCustomError('Failed to send message. Please try again.');
    },
  });

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();

    if (newMessage.trim() && !isSending) {
      // Send via HTTP (saves to database)
      sendMessageMutate({
        roomId,
        senderId: userId,
        content: newMessage.trim()
      });
    }
  };

  return (
    <div className="border border-gray-300 rounded-lg h-96 flex flex-col bg-white shadow-sm">
      {/* Chat Header with Socket Status */}
      <div className="px-4 py-3 bg-gray-50 border-b border-gray-200 rounded-t-lg flex justify-between items-center">
        <h3 className="text-base font-semibold text-gray-800 m-0">
          Room Chat - {roomId}
        </h3>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-600">You: {userId}</span>

          {/* Socket.IO Connection Status */}
          <span className={`text-xs px-2 py-1 rounded font-medium ${
            isConnected
              ? 'bg-green-100 text-green-700 border border-green-200'
              : 'bg-red-100 text-red-700 border border-red-200'
          }`}>
            {isConnected ? 'LIVE' : 'OFFLINE'}
          </span>

          {isLoading && (
            <span className="text-xs text-blue-500 bg-blue-50 px-2 py-1 rounded border border-blue-200">
              LOADING
            </span>
          )}
          {isSending && (
            <span className="text-xs text-orange-500 bg-orange-50 px-2 py-1 rounded border border-orange-200">
              SENDING
            </span>
          )}
        </div>
      </div>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
        {/* Loading State */}
        {isLoading && (
          <div className="text-center py-8 text-gray-500 italic">
            Loading messages from database...
          </div>
        )}

        {/* Error States */}
        {(customError || connectionError) && (
          <div className="text-center py-4 mx-4 text-red-700 bg-red-50 rounded border border-red-200">
            <div className="font-medium mb-2">Error</div>
            <div className="text-sm">{customError || connectionError}</div>
            <button
              onClick={() => {
                setCustomError('');
                refetch();
              }}
              className="mt-2 px-3 py-1 bg-red-500 text-white text-xs rounded hover:bg-red-600 transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !customError && !connectionError && messages.length === 0 && (
          <div className="text-center py-8 text-gray-500 italic">
            No messages yet. Start the conversation!
          </div>
        )}

        {/* Messages List */}
        {messages.map((message: Message) => (
          <div
            key={message.id}
            className={`max-w-[70%] p-3 rounded-lg ${
              message.senderId === userId
                ? 'self-end bg-blue-500 text-white'
                : 'self-start bg-gray-100 text-gray-900'
            }`}
          >
            <div className="flex justify-between items-center text-xs mb-1 opacity-80">
              <span className="font-medium">
                {message.senderId} (ID: {message.id})
              </span>
              <span title={message.createdAt}>
                {new Date(message.createdAt).toLocaleTimeString()}
              </span>
            </div>
            <div className="text-sm leading-relaxed">
              {message.content}
            </div>
          </div>
        ))}
      </div>

      {/* Message Input Form */}
      <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-200 flex gap-3">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder={isConnected ? "Type your message..." : "Connecting to real-time server..."}
          disabled={isLoading || isSending}
          className="flex-1 px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed"
        />
        <button
          type="submit"
          disabled={isLoading || isSending || !newMessage.trim()}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-medium"
        >
          {isSending ? 'Sending...' : 'Send'}
        </button>
      </form>
    </div>
  );
};

export default ChatComponent;