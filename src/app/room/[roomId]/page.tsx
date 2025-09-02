'use client'

import { useParams } from 'next/navigation'
import ChatWindow from '@/components/chat/ChatWindow'

export default function GameRoom() {
    const params = useParams();
    const roomId = params?.roomId as string; 

  return <ChatWindow roomId={roomId} userId="1" />;
}