'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useState } from 'react';
import { SocketProvider } from '@/app/contexts/SocketContext';

interface AppProviderProps {
  children: React.ReactNode;
}

export default function AppProvider({ children }: AppProviderProps) {

  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000, 
        retry: 3,
        refetchOnWindowFocus: true, 
      },
      mutations: {
        retry: 1, 
      },
    },
  }));

  return (
    <SocketProvider>
    <QueryClientProvider client={queryClient}>
      {children}
     
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider></SocketProvider>
  );
}