import React, { useState, useRef, useEffect, useCallback } from "react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { Send, LogOut, Users, Loader2, MessageSquareDashed, ImagePlus, X } from "lucide-react";
import { useUser } from "@/hooks/use-user";
import { useChatMessages, useSendChatMessage } from "@/hooks/use-chat";
import { Button, Input, cn } from "@/components/ui";

const APP_TITLE = "Friends Chat";
const MAX_IMAGE_SIZE_MB = 4;

export default function Chat() {
  const { username, logout } = useUser();
  const [text, setText] = useState("");
  const [imageData, setImageData] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const prevMessageCountRef = useRef<number>(0);
  const unreadCountRef = useRef<number>(0);
  const isHiddenRef = useRef<boolean>(document.hidden);

  const { data: messages, isLoading, isError } = useChatMessages();
  const { mutate: sendMessage, isPending: isSending } = useSendChatMessage();

  // Scroll to bottom when messages update
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages?.length]);

  // Unread message tracking
  useEffect(() => {
    const currentCount = messages?.length ?? 0;

    if (isHiddenRef.current) {
      const newMessages = currentCount - prevMessageCountRef.current;
      if (newMessages > 0) {
        unreadCountRef.current += newMessages;
        document.title = `(${unreadCountRef.current}) ${APP_TITLE}`;
      }
    }

    prevMessageCountRef.current = currentCount;
  }, [messages?.length]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      isHiddenRef.current = document.hidden;
      if (!document.hidden) {
        // Tab is visible again — reset unread count
        unreadCountRef.current = 0;
        document.title = APP_TITLE;
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      document.title = APP_TITLE;
    };
  }, []);

  const handleImageSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageError(null);

    if (!file.type.startsWith("image/")) {
      setImageError("Only image files are allowed.");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
      setImageError(`Image must be under ${MAX_IMAGE_SIZE_MB}MB.`);
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      setImageData(ev.target?.result as string);
    };
    reader.readAsDataURL(file);

    // Reset the input so the same file can be re-selected
    e.target.value = "";
  }, []);

  const clearImage = useCallback(() => {
    setImageData(null);
    setImageError(null);
  }, []);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const hasText = text.trim().length > 0;
    const hasImage = imageData != null;
    if ((!hasText && !hasImage) || !username) return;

    sendMessage(
      { data: { username, text: text.trim(), imageData: imageData ?? undefined } },
      {
        onSuccess: () => {
          setText("");
          setImageData(null);
          setImageError(null);
        },
      }
    );
  };

  const canSend = (text.trim().length > 0 || imageData != null) && !isSending;

  return (
    <div className="flex flex-col h-[100dvh] bg-background">
      {/* Header */}
      <header className="h-16 flex-none flex items-center justify-between px-4 sm:px-6 border-b border-border/50 bg-card/50 backdrop-blur-xl z-10 sticky top-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center border border-primary/20">
            <Users className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-display font-semibold text-foreground text-lg leading-tight">Global Room</h1>
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              Live chat
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-secondary/50 border border-border/50">
            <div className="w-6 h-6 rounded-md bg-gradient-to-tr from-accent to-primary flex items-center justify-center text-xs font-bold text-white shadow-inner">
              {username?.charAt(0).toUpperCase()}
            </div>
            <span className="text-sm font-medium text-foreground">{username}</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={logout}
            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            title="Change Name"
          >
            <LogOut className="w-5 h-5" />
          </Button>
        </div>
      </header>

      {/* Messages Area */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6" ref={scrollRef}>
        {isLoading ? (
          <div className="h-full flex flex-col items-center justify-center text-muted-foreground gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm font-medium">Connecting...</p>
          </div>
        ) : isError ? (
          <div className="h-full flex flex-col items-center justify-center text-destructive gap-2">
            <p className="font-semibold">Failed to load messages</p>
            <p className="text-sm opacity-80">Retrying connection...</p>
          </div>
        ) : messages?.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-muted-foreground gap-4">
            <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center border border-border">
              <MessageSquareDashed className="w-8 h-8 opacity-50" />
            </div>
            <p className="font-medium">No messages yet. Be the first to say hello!</p>
          </div>
        ) : (
          <div className="flex flex-col gap-5 pb-4">
            <AnimatePresence initial={false}>
              {messages?.map((msg, idx) => {
                const isOwn = msg.username === username;
                const showHeader =
                  idx === 0 || messages[idx - 1].username !== msg.username;

                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className={cn(
                      "flex flex-col max-w-[85%] sm:max-w-[75%]",
                      isOwn ? "self-end items-end" : "self-start items-start"
                    )}
                  >
                    {showHeader && (
                      <div className="flex items-center gap-2 mb-1.5 px-1">
                        {!isOwn && (
                          <span className="text-xs font-medium text-white/70">
                            {msg.username}
                          </span>
                        )}
                        <span className="text-[10px] font-medium text-white/30">
                          {format(new Date(msg.createdAt), "h:mm a")}
                        </span>
                      </div>
                    )}

                    {/* Image attachment */}
                    {msg.imageData && (
                      <div
                        className={cn(
                          "mb-1 overflow-hidden rounded-2xl border border-border/30 shadow-sm max-w-[280px]",
                          isOwn ? "rounded-tr-sm" : "rounded-tl-sm"
                        )}
                      >
                        <img
                          src={msg.imageData}
                          alt="Shared image"
                          className="block w-full h-auto max-h-[320px] object-cover cursor-pointer"
                          onClick={() => window.open(msg.imageData!, "_blank")}
                        />
                      </div>
                    )}

                    {/* Text bubble — only show if there's text */}
                    {msg.text && (
                      <div
                        className={cn(
                          "px-4 py-2.5 rounded-2xl text-[15px] leading-relaxed shadow-sm",
                          isOwn
                            ? "bg-primary text-primary-foreground rounded-tr-sm"
                            : "bg-secondary border border-border/50 text-foreground rounded-tl-sm"
                        )}
                        style={{ wordBreak: "break-word" }}
                      >
                        {msg.text}
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </main>

      {/* Input Area */}
      <footer className="flex-none p-4 bg-card/80 backdrop-blur-xl border-t border-border/50">
        {/* Image preview */}
        {imageData && (
          <div className="max-w-4xl mx-auto mb-3 relative inline-flex">
            <div className="relative rounded-xl overflow-hidden border border-border/50 shadow-md">
              <img
                src={imageData}
                alt="Image to send"
                className="h-20 w-auto max-w-[200px] object-cover block"
              />
              <button
                type="button"
                onClick={clearImage}
                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 flex items-center justify-center hover:bg-black/90 transition-colors"
              >
                <X className="w-3 h-3 text-white" />
              </button>
            </div>
          </div>
        )}

        {imageError && (
          <p className="max-w-4xl mx-auto mb-2 px-1 text-xs text-destructive">{imageError}</p>
        )}

        <form
          onSubmit={handleSend}
          className="max-w-4xl mx-auto flex items-end gap-2 bg-secondary/50 p-1.5 rounded-2xl border border-border/50 focus-within:border-primary/50 focus-within:bg-secondary/80 transition-colors"
        >
          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageSelect}
          />

          {/* Image attach button */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              "h-10 w-10 shrink-0 rounded-xl ml-1 flex items-center justify-center transition-colors",
              imageData
                ? "text-primary bg-primary/10"
                : "text-muted-foreground hover:text-foreground hover:bg-white/5"
            )}
            title="Attach image"
          >
            <ImagePlus className="w-5 h-5" />
          </button>

          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={imageData ? "Add a caption..." : `Message as ${username}...`}
            className="flex-1 bg-transparent border-0 focus-visible:ring-0 focus-visible:border-0 shadow-none px-2 py-3 h-auto min-h-[48px] text-[15px]"
            autoComplete="off"
            maxLength={2000}
          />
          <Button
            type="submit"
            size="icon"
            disabled={!canSend}
            className={cn(
              "h-10 w-10 shrink-0 rounded-xl mb-1 mr-1 transition-all duration-300",
              canSend
                ? "bg-primary text-primary-foreground"
                : "bg-white/5 text-white/30 hover:bg-white/10"
            )}
          >
            {isSending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4 ml-0.5" />
            )}
          </Button>
        </form>
        <div className="max-w-4xl mx-auto mt-2 px-2 flex justify-between items-center text-[10px] text-muted-foreground">
          <span>Press Enter to send</span>
          <span className={text.length > 1900 ? "text-destructive" : ""}>
            {text.length}/2000
          </span>
        </div>
      </footer>
    </div>
  );
}
