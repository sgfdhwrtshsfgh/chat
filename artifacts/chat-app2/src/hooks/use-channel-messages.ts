import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export type Channel = "charlie-kirk" | "links" | "ans";

export const CHANNELS: { id: Channel; label: string; emoji: string; description: string }[] = [
  { id: "charlie-kirk", label: "charlie-kirk", emoji: "😂", description: "General chat" },
  { id: "links", label: "links", emoji: "🔗", description: "Share links" },
  { id: "ans", label: "ans", emoji: "📢", description: "Answers" },
];

export function channelQueryKey(channel: Channel) {
  return [`/api/messages`, channel] as const;
}

export function useChannelMessages(channel: Channel) {
  return useQuery({
    queryKey: channelQueryKey(channel),
    queryFn: async ({ signal }) => {
      const res = await fetch(`/api/messages?channel=${channel}`, { signal });
      if (!res.ok) throw new Error("Failed to fetch messages");
      return res.json();
    },
    refetchInterval: 5000,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: false,
    staleTime: 4000,
  });
}

export function useSendChannelMessage(channel: Channel) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      username: string;
      text: string;
      imageData?: string | null;
      type?: "message" | "join";
      replyToId?: number | null;
    }) => {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, channel }),
      });
      if (!res.ok) throw new Error("Failed to send message");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: channelQueryKey(channel) });
    },
  });
}
