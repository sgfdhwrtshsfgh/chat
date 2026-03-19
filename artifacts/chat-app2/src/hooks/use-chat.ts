import { useQueryClient } from "@tanstack/react-query";
import { 
  useGetMessages, 
  useSendMessage, 
  getGetMessagesQueryKey 
} from "@workspace/api-client-react";

export function useChatMessages() {
  return useGetMessages({
    query: {
      // Poll every 3 seconds to get new messages
      refetchInterval: 3000,
      staleTime: 1000,
    }
  });
}

export function useSendChatMessage() {
  const queryClient = useQueryClient();
  
  return useSendMessage({
    mutation: {
      onSuccess: () => {
        // Invalidate the messages query to fetch the new message immediately
        queryClient.invalidateQueries({ queryKey: getGetMessagesQueryKey() });
      }
    }
  });
}
