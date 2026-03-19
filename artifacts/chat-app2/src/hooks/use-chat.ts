import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetMessages,
  useSendMessage,
  getGetMessagesQueryKey,
  useGetPresence,
  useUpdatePresence,
} from "@workspace/api-client-react";

export function useChatMessages() {
  return useGetMessages({
    query: {
      refetchInterval: 3000,
      staleTime: 1000,
    },
  });
}

export function useSendChatMessage() {
  const queryClient = useQueryClient();

  return useSendMessage({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMessagesQueryKey() });
      },
    },
  });
}

export function usePresenceSync(username: string | null): string[] {
  const { mutate: updatePresence } = useUpdatePresence();
  const { data } = useGetPresence({
    query: {
      refetchInterval: 15000,
    },
  });

  useEffect(() => {
    if (!username) return;

    // Announce presence immediately
    updatePresence({ data: { username } });

    // Heartbeat every 20 seconds
    const interval = setInterval(() => {
      updatePresence({ data: { username } });
    }, 20000);

    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username]);

  return data?.users ?? [];
}
