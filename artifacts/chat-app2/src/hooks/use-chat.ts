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
      refetchInterval: 5000,
      refetchIntervalInBackground: true,
      refetchOnWindowFocus: false,
      staleTime: 4000,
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

export function usePresenceSync(
  username: string | null,
  lastSeenMessageId?: number | null
): { onlineUsers: string[]; seenBy: Record<string, number> } {
  const { mutate: updatePresence } = useUpdatePresence();
  const { data } = useGetPresence({
    query: {
      refetchInterval: 20000,
      refetchOnWindowFocus: false,
    },
  });

  useEffect(() => {
    if (!username) return;
    updatePresence({
      data: {
        username,
        ...(lastSeenMessageId != null ? { lastSeenMessageId } : {}),
      },
    });
    const interval = setInterval(() => {
      updatePresence({
        data: {
          username,
          ...(lastSeenMessageId != null ? { lastSeenMessageId } : {}),
        },
      });
    }, 20000);
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username, lastSeenMessageId]);

  return {
    onlineUsers: data?.users ?? [],
    seenBy: data?.seenBy ?? {},
  };
}

async function fetchTypingUsers(): Promise<string[]> {
  const res = await fetch("/api/typing");
  const json = await res.json();
  return json.users ?? [];
}

export function useTypingIndicator(username: string | null) {
  const lastSentRef = useRef<number>(0);

  const { data: typingUsers = [] } = useQuery({
    queryKey: ["typing"],
    queryFn: fetchTypingUsers,
    refetchInterval: 3000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: false,
    staleTime: 2000,
  });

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

  const others = typingUsers.filter((u) => u !== username);

  return { typingUsers: others, notifyTyping };
}
