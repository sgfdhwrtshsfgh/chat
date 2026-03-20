import { useEffect, useCallback, useRef } from "react";
import { useQueryClient, useQuery } from "@tanstack/react-query";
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
      // Keep polling even when the tab is hidden — needed for unread count
      refetchIntervalInBackground: true,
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
    updatePresence({ data: { username } });
    const interval = setInterval(() => {
      updatePresence({ data: { username } });
    }, 20000);
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username]);

  return data?.users ?? [];
}

async function fetchTypingUsers(): Promise<string[]> {
  const res = await fetch("/api/typing");
  const json = await res.json();
  return json.users ?? [];
}

export function useTypingIndicator(username: string | null) {
  const lastSentRef = useRef<number>(0);

  // Poll who's typing every 2 seconds
  const { data: typingUsers = [] } = useQuery({
    queryKey: ["typing"],
    queryFn: fetchTypingUsers,
    refetchInterval: 2000,
    refetchIntervalInBackground: false,
    staleTime: 1000,
  });

  // Send typing event — debounced to once per second
  const notifyTyping = useCallback(() => {
    if (!username) return;
    const now = Date.now();
    if (now - lastSentRef.current < 1000) return;
    lastSentRef.current = now;
    fetch("/api/typing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username }),
    }).catch(() => {});
  }, [username]);

  // Filter out the current user from the display list
  const others = typingUsers.filter((u) => u !== username);

  return { typingUsers: others, notifyTyping };
}
