import React, { useState, useRef, useEffect, useCallback } from "react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { Send, LogOut, Users, Loader2, MessageSquareDashed, ImagePlus, X, Smile, Camera, Reply, CornerUpLeft, Hash } from "lucide-react";
import { useUser } from "@/hooks/use-user";
import { usePresenceSync, useTypingIndicator } from "@/hooks/use-chat";
import { useChannelMessages, useSendChannelMessage, CHANNELS, type Channel } from "@/hooks/use-channel-messages";
import { Button, Input, cn } from "@/components/ui";
import { EmojiPicker } from "@/components/emoji-picker";
import { GifPicker } from "@/components/gif-picker";
import { CameraModal } from "@/components/camera-modal";

const URL_REGEX = /https?:\/\/[^\s<>"]+/g;

function renderMessageText(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  URL_REGEX.lastIndex = 0;
  while ((match = URL_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    parts.push(
      <a
        key={match.index}
        href={match[0]}
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-2 hover:opacity-75 break-all"
        onClick={(e) => e.stopPropagation()}
      >
        {match[0]}
      </a>
    );
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts.length > 0 ? parts : [text];
}

const APP_TITLE = "chat";
const MAX_IMAGE_SIZE_MB = 4;
const QUICK_EMOJIS = ["❤️", "😂", "😮", "😢", "😡", "👍"];

const EMOJI_ONLY_RE = /^[\p{Emoji_Presentation}\p{Extended_Pictographic}\s\u200d\ufe0f]+$/u;

function isEmojiOnly(text: string): boolean {
  return EMOJI_ONLY_RE.test(text.trim()) && text.trim().length > 0;
}

function getEmojiSize(text: string): string {
  const count = [...text.trim()].filter((ch) => EMOJI_ONLY_RE.test(ch)).length;
  if (count <= 1) return "text-5xl";
  if (count <= 3) return "text-4xl";
  return "text-3xl";
}

type ReplyPreview = {
  id: number;
  username: string;
  text: string;
  imageData?: string | null;
};

type MessageWithReactions = {
  id: number;
  username: string;
  text: string;
  imageData: string | null;
  type: "message" | "join";
  replyToId: number | null;
  replyTo: ReplyPreview | null;
  channel: string;
  createdAt: string;
  reactions: Record<string, string[]>;
};

function getUserColor(username: string): string {
  const colors = [
    "bg-red-500","bg-orange-500","bg-amber-500","bg-yellow-500",
    "bg-lime-500","bg-green-500","bg-teal-500","bg-cyan-500",
    "bg-blue-500","bg-indigo-500","bg-violet-500","bg-purple-500",
    "bg-fuchsia-500","bg-pink-500","bg-rose-500",
  ];
  let hash = 0;
  for (let i = 0; i < username.length; i++) {
    hash = username.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

function processImageFile(
  file: File,
  onSuccess: (dataUrl: string) => void,
  onError: (msg: string) => void
) {
  if (!file.type.startsWith("image/")) {
    onError("Only image files are allowed.");
    return;
  }
  if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
    onError(`Image must be under ${MAX_IMAGE_SIZE_MB}MB.`);
    return;
  }
  const reader = new FileReader();
  reader.onload = (ev) => onSuccess(ev.target?.result as string);
  reader.readAsDataURL(file);
}

const FAVICON_NORMAL = "/favicon.svg";
const FAVICON_UNREAD = "/favicon-unread.svg";

function setFavicon(href: string) {
  let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.href = href;
}

export default function Chat() {
  const { username, logout } = useUser();
  const [activeChannel, setActiveChannel] = useState<Channel>("charlie-kirk");
  const [text, setText] = useState("");
  const [imageData, setImageData] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [activePickerId, setActivePickerId] = useState<number | null>(null);
  const [replyingTo, setReplyingTo] = useState<MessageWithReactions | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const prevMessageCountRef = useRef<number>(0);
  const unreadCountRef = useRef<number>(0);
  const isHiddenRef = useRef<boolean>(document.hidden);

  const { data: messages, isLoading, isError } = useChannelMessages(activeChannel);
  const { mutate: sendMessage, isPending: isSending } = useSendChannelMessage(activeChannel);

  const lastMessageId = (messages as MessageWithReactions[] | undefined)
    ?.filter((m) => m.type === "message")
    .slice(-1)[0]?.id ?? null;

  const { onlineUsers, seenBy } = usePresenceSync(
    username,
    !isHiddenRef.current ? lastMessageId : null
  );
  const { typingUsers, notifyTyping } = useTypingIndicator(username);

  useEffect(() => {
    const justJoined = sessionStorage.getItem("chat_just_joined");
    if (justJoined && username) {
      sessionStorage.removeItem("chat_just_joined");
      fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, text: "joined the room", type: "join", channel: activeChannel }),
      }).catch(() => {});
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages?.length, activeChannel]);

  useEffect(() => {
    const currentCount = (messages as unknown[])?.length ?? 0;
    if (isHiddenRef.current) {
      const newCount = currentCount - prevMessageCountRef.current;
      if (newCount > 0) {
        unreadCountRef.current += newCount;
        document.title = `(${unreadCountRef.current}) ${APP_TITLE}`;
        setFavicon(FAVICON_UNREAD);
      }
    }
    prevMessageCountRef.current = currentCount;
  }, [messages]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      isHiddenRef.current = document.hidden;
      if (!document.hidden) {
        unreadCountRef.current = 0;
        document.title = APP_TITLE;
        setFavicon(FAVICON_NORMAL);
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      document.title = APP_TITLE;
      setFavicon(FAVICON_NORMAL);
    };
  }, []);

  const switchChannel = useCallback((ch: Channel) => {
    setActiveChannel(ch);
    setText("");
    setImageData(null);
    setImageError(null);
    setReplyingTo(null);
    setActivePickerId(null);
    setShowEmojiPicker(false);
    setShowGifPicker(false);
    prevMessageCountRef.current = 0;
  }, []);

  const handleImageSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageError(null);
    processImageFile(file, (dataUrl) => setImageData(dataUrl), (msg) => setImageError(msg));
    e.target.value = "";
  }, []);

  const handlePaste = useCallback((e: React.ClipboardEvent<HTMLInputElement>) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith("image/")) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          setImageError(null);
          processImageFile(file, (dataUrl) => setImageData(dataUrl), (msg) => setImageError(msg));
        }
        break;
      }
    }
  }, []);

  const clearImage = useCallback(() => { setImageData(null); setImageError(null); }, []);

  const handleEmojiSelect = useCallback((emoji: string) => {
    setText((prev) => prev + emoji);
    setShowEmojiPicker(false);
    inputRef.current?.focus();
  }, []);

  const handleCameraCapture = useCallback((dataUrl: string) => {
    setShowCameraModal(false);
    setImageData(dataUrl);
    setImageError(null);
  }, []);

  const handleGifSelect = useCallback((gifUrl: string) => {
    setShowGifPicker(false);
    if (!username) return;
    sendMessage(
      { username, text: "", imageData: gifUrl, type: "message", replyToId: replyingTo?.id ?? null },
      { onSuccess: () => { setImageData(null); setImageError(null); setReplyingTo(null); } }
    );
  }, [username, sendMessage, replyingTo]);

  const toggleReaction = useCallback((messageId: number, emoji: string) => {
    if (!username) return;
    setActivePickerId(null);
    fetch(`/api/messages/${messageId}/react`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, emoji }),
    }).catch(() => {});
  }, [username]);

  const startReply = useCallback((msg: MessageWithReactions) => {
    setReplyingTo(msg);
    inputRef.current?.focus();
  }, []);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const hasText = text.trim().length > 0;
    const hasImage = imageData != null;
    if ((!hasText && !hasImage) || !username) return;
    sendMessage(
      { username, text: text.trim(), imageData: imageData ?? null, type: "message", replyToId: replyingTo?.id ?? null },
      { onSuccess: () => { setText(""); setImageData(null); setImageError(null); setReplyingTo(null); } }
    );
  };

  const canSend = (text.trim().length > 0 || imageData != null) && !isSending;
  const allMessages = messages as MessageWithReactions[] | undefined;
  const activeChannelInfo = CHANNELS.find((c) => c.id === activeChannel)!;

  return (
    <div className="flex h-[100dvh] bg-background overflow-hidden">

      {/* ── Discord-style left sidebar ── */}
      <aside className="flex flex-col w-14 sm:w-52 shrink-0 bg-black/30 border-r border-border/40">
        {/* Server name */}
        <div className="h-14 flex items-center px-3 sm:px-4 border-b border-border/40 shrink-0">
          <div className="w-8 h-8 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center shrink-0">
            <Users className="w-4 h-4 text-primary" />
          </div>
          <span className="hidden sm:block ml-2.5 font-bold text-sm text-foreground truncate">Nexus</span>
        </div>

        {/* Channel list */}
        <div className="flex-1 overflow-y-auto py-3 px-1.5 sm:px-2 flex flex-col gap-0.5">
          <p className="hidden sm:block text-[10px] font-bold text-muted-foreground uppercase tracking-wider px-2 mb-1">Channels</p>
          {CHANNELS.map((ch) => {
            const isActive = ch.id === activeChannel;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => switchChannel(ch.id)}
                className={cn(
                  "w-full flex items-center gap-2 rounded-lg px-2 py-2 text-left transition-all",
                  isActive
                    ? "bg-primary/20 text-foreground"
                    : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                )}
                title={`#${ch.label}`}
              >
                <span className="text-base shrink-0 leading-none">{ch.emoji}</span>
                <span className="hidden sm:block text-sm font-medium truncate">{ch.label}</span>
              </button>
            );
          })}
        </div>

        {/* User footer */}
        <div className="shrink-0 h-14 border-t border-border/40 flex items-center gap-2 px-2">
          <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0", getUserColor(username ?? ""))}>
            {username?.charAt(0).toUpperCase()}
          </div>
          <span className="hidden sm:block text-sm font-medium text-foreground truncate flex-1">{username}</span>
          <button
            type="button"
            onClick={logout}
            title="Change Name"
            className="shrink-0 w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>

      {/* ── Main chat area ── */}
      <div className="flex flex-col flex-1 min-w-0">

        {/* Channel header */}
        <header className="h-14 flex-none flex items-center gap-3 px-4 border-b border-border/50 bg-card/50 backdrop-blur-xl z-10">
          <div className="flex items-center gap-2">
            <span className="text-xl leading-none">{activeChannelInfo.emoji}</span>
            <div>
              <h1 className="font-bold text-foreground text-base leading-tight">{activeChannelInfo.label}</h1>
              <p className="text-[10px] text-muted-foreground">{activeChannelInfo.description}</p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-lg bg-secondary/40 border border-border/40">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              <span className="text-[11px] text-muted-foreground">{onlineUsers.length} online</span>
            </div>
          </div>
        </header>

        {/* Online users strip */}
        <div className="flex-none px-4 py-1.5 border-b border-border/30 bg-card/20 flex items-center gap-2 min-h-[32px]">
          <Hash className="w-3 h-3 text-muted-foreground shrink-0" />
          <div className="flex items-center gap-1.5 flex-wrap">
            {onlineUsers.length === 0 ? (
              <span className="text-[11px] text-muted-foreground italic">nobody yet…</span>
            ) : (
              onlineUsers.slice(0, 10).map((user) => (
                <div key={user} title={user} className={cn("flex items-center gap-1 pl-1 pr-2 py-0.5 rounded-full text-[11px] font-medium text-white", getUserColor(user))}>
                  <span className="w-3.5 h-3.5 rounded-full bg-black/20 flex items-center justify-center text-[8px] font-bold">
                    {user.charAt(0).toUpperCase()}
                  </span>
                  {user}
                </div>
              ))
            )}
            {onlineUsers.length > 10 && (
              <span className="text-[11px] text-muted-foreground">+{onlineUsers.length - 10} more</span>
            )}
          </div>
        </div>

        {/* Messages */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6" ref={scrollRef}>
          {isLoading ? (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm font-medium">Connecting...</p>
            </div>
          ) : isError ? (
            <div className="h-full flex flex-col items-center justify-center text-destructive gap-2">
              <p className="font-semibold">Failed to load messages</p>
              <p className="text-sm opacity-80">Retrying...</p>
            </div>
          ) : allMessages?.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground gap-4">
              <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center border border-border text-3xl">
                {activeChannelInfo.emoji}
              </div>
              <div className="text-center">
                <p className="font-semibold text-foreground">Welcome to #{activeChannelInfo.label}</p>
                <p className="text-sm mt-1">{activeChannelInfo.description} — be the first to say something!</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4 pb-4" onClick={() => setActivePickerId(null)}>
              <AnimatePresence initial={false}>
                {allMessages?.map((msg, idx) => {
                  if (msg.type === "join") {
                    return (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-center justify-center gap-2 my-1"
                      >
                        <div className="h-px flex-1 bg-border/30" />
                        <span className="text-[11px] text-muted-foreground px-2 whitespace-nowrap">
                          ✨ <span className="font-medium text-foreground/60">{msg.username}</span> joined the room
                        </span>
                        <div className="h-px flex-1 bg-border/30" />
                      </motion.div>
                    );
                  }

                  const isOwn = msg.username === username;
                  const showHeader = idx === 0 || allMessages[idx - 1].username !== msg.username || allMessages[idx - 1].type === "join";
                  const msgReactions = msg.reactions ?? {};
                  const isPickerOpen = activePickerId === msg.id;
                  const seenByUsers = Object.entries(seenBy)
                    .filter(([user, msgId]) => msgId === msg.id && user !== username)
                    .map(([user]) => user);

                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      className={cn("group flex flex-col max-w-[85%] sm:max-w-[75%]", isOwn ? "self-end items-end" : "self-start items-start")}
                    >
                      {showHeader && (
                        <div className="flex items-center gap-2 mb-1.5 px-1">
                          {!isOwn && <span className="text-xs font-medium text-white/70">{msg.username}</span>}
                          <span className="text-[10px] font-medium text-white/30">{format(new Date(msg.createdAt), "h:mm a")}</span>
                        </div>
                      )}

                      {/* Reply quote */}
                      {msg.replyTo && (
                        <div
                          className={cn("mb-1 max-w-full px-3 py-1.5 rounded-xl border-l-2 border-primary/50 bg-white/5 cursor-pointer hover:bg-white/10 transition-colors", isOwn ? "mr-9 self-end" : "ml-9 self-start")}
                          onClick={() => { const el = document.getElementById(`msg-${msg.replyTo!.id}`); el?.scrollIntoView({ behavior: "smooth", block: "center" }); }}
                        >
                          <div className="flex items-center gap-1 mb-0.5">
                            <CornerUpLeft className="w-3 h-3 text-primary/60 shrink-0" />
                            <span className="text-[10px] font-semibold text-primary/70">{msg.replyTo.username}</span>
                          </div>
                          <p className="text-[11px] text-muted-foreground/80 truncate max-w-[220px]">
                            {msg.replyTo.imageData ? "📷 Image" : msg.replyTo.text || "Message"}
                          </p>
                        </div>
                      )}

                      {/* Bubble row */}
                      <div id={`msg-${msg.id}`} className={cn("relative flex items-center gap-1.5", isOwn ? "flex-row-reverse" : "flex-row")}>
                        <AnimatePresence>
                          {isPickerOpen && (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.8, y: 6 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.8, y: 6 }}
                              transition={{ type: "spring", stiffness: 400, damping: 25 }}
                              className={cn("absolute bottom-full mb-2 z-30 flex items-center gap-0.5 bg-card/95 backdrop-blur-md border border-border/60 rounded-full px-2 py-1.5 shadow-2xl", isOwn ? "right-8" : "left-8")}
                              onClick={(e) => e.stopPropagation()}
                            >
                              {QUICK_EMOJIS.map((emoji) => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => toggleReaction(msg.id, emoji)}
                                  className="text-xl w-9 h-9 flex items-center justify-center rounded-full hover:scale-125 hover:bg-white/10 active:scale-110 transition-all duration-150"
                                >
                                  {emoji}
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>

                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-all">
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); setActivePickerId(isPickerOpen ? null : msg.id); }}
                            className="w-7 h-7 shrink-0 rounded-full flex items-center justify-center bg-card/70 border border-border/40 text-muted-foreground hover:text-foreground transition-colors shadow-sm"
                          >
                            <Smile className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); startReply(msg); }}
                            className="w-7 h-7 shrink-0 rounded-full flex items-center justify-center bg-card/70 border border-border/40 text-muted-foreground hover:text-foreground transition-colors shadow-sm"
                            title="Reply"
                          >
                            <Reply className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {msg.imageData && (
                          <div className={cn("overflow-hidden rounded-2xl border border-border/30 shadow-sm max-w-[280px]", isOwn ? "rounded-tr-sm" : "rounded-tl-sm")}>
                            <img src={msg.imageData} alt="Shared image" className="block w-full h-auto max-h-[320px] object-cover cursor-pointer" onClick={() => window.open(msg.imageData!, "_blank")} />
                          </div>
                        )}

                        {msg.text && (
                          isEmojiOnly(msg.text) ? (
                            <div className={cn("leading-none select-none", getEmojiSize(msg.text))}>
                              {msg.text.trim()}
                            </div>
                          ) : (
                            <div
                              className={cn("px-4 py-2.5 rounded-2xl text-[15px] leading-relaxed shadow-sm", isOwn ? "bg-primary text-primary-foreground rounded-tr-sm" : "bg-secondary border border-border/50 text-foreground rounded-tl-sm")}
                              style={{ wordBreak: "break-word" }}
                            >
                              {renderMessageText(msg.text)}
                            </div>
                          )
                        )}
                      </div>

                      {/* Reaction badges */}
                      {Object.keys(msgReactions).length > 0 && (
                        <div className={cn("flex flex-wrap gap-1 mt-1.5", isOwn ? "justify-end pr-9" : "justify-start pl-9")}>
                          {Object.entries(msgReactions).map(([emoji, users]) => {
                            const mine = users.includes(username ?? "");
                            return (
                              <button
                                key={emoji}
                                type="button"
                                onClick={(e) => { e.stopPropagation(); toggleReaction(msg.id, emoji); }}
                                className={cn("flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border transition-all select-none", mine ? "bg-primary/20 border-primary/50 text-primary hover:bg-primary/30" : "bg-secondary/80 border-border/50 text-foreground/70 hover:bg-secondary hover:border-border")}
                              >
                                <span>{emoji}</span>
                                <span>{users.length}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Seen indicators */}
                      {seenByUsers.length > 0 && (
                        <div className={cn("flex items-center gap-1 mt-1.5", isOwn ? "justify-end pr-9" : "justify-start pl-9")}>
                          <span className="text-[10px] text-muted-foreground">Seen by</span>
                          {seenByUsers.slice(0, 4).map((user, i) => (
                            <span key={user} className="flex items-center gap-0.5">
                              <div className={cn("w-3.5 h-3.5 rounded-full flex items-center justify-center text-[7px] font-bold text-white shrink-0", getUserColor(user))}>
                                {user.charAt(0).toUpperCase()}
                              </div>
                              <span className="text-[10px] font-medium text-muted-foreground">
                                {user}{i < Math.min(seenByUsers.length, 4) - 1 ? "," : ""}
                              </span>
                            </span>
                          ))}
                          {seenByUsers.length > 4 && <span className="text-[10px] text-muted-foreground">+{seenByUsers.length - 4} more</span>}
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </main>

        {/* Typing indicator */}
        <AnimatePresence>
          {typingUsers.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              className="flex-none px-5 py-1.5 flex items-center gap-2 bg-card/60 backdrop-blur-sm border-t border-border/30"
            >
              <div className="flex gap-0.5 items-end">
                {[0, 150, 300].map((delay) => (
                  <span key={delay} className="block w-1.5 h-1.5 rounded-full bg-primary/70 animate-bounce" style={{ animationDelay: `${delay}ms` }} />
                ))}
              </div>
              <span className="text-xs text-muted-foreground">
                {typingUsers.length === 1 ? `${typingUsers[0]} is typing…` : `${typingUsers.slice(0, -1).join(", ")} and ${typingUsers[typingUsers.length - 1]} are typing…`}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Input area */}
        <footer className="flex-none p-4 bg-card/80 backdrop-blur-xl border-t border-border/50">
          <AnimatePresence>
            {replyingTo && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="max-w-4xl mx-auto mb-2 overflow-hidden">
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-border/40 border-l-2 border-l-primary/60">
                  <CornerUpLeft className="w-3.5 h-3.5 text-primary/60 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-semibold text-primary/70">{replyingTo.username}</span>
                    <p className="text-[11px] text-muted-foreground truncate">{replyingTo.imageData ? "📷 Image" : replyingTo.text || "Message"}</p>
                  </div>
                  <button type="button" onClick={() => setReplyingTo(null)} className="shrink-0 w-5 h-5 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 transition-colors">
                    <X className="w-3 h-3 text-muted-foreground" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {imageData && (
            <div className="max-w-4xl mx-auto mb-3 inline-flex">
              <div className="relative rounded-xl overflow-hidden border border-border/50 shadow-md">
                <img src={imageData} alt="To send" className="h-20 w-auto max-w-[200px] object-cover block" />
                <button type="button" onClick={clearImage} className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 flex items-center justify-center hover:bg-black/90 transition-colors">
                  <X className="w-3 h-3 text-white" />
                </button>
              </div>
            </div>
          )}
          {imageError && <p className="max-w-4xl mx-auto mb-2 px-1 text-xs text-destructive">{imageError}</p>}

          <form onSubmit={handleSend} className="max-w-4xl mx-auto flex items-end gap-2 bg-secondary/50 p-1.5 rounded-2xl border border-border/50 focus-within:border-primary/50 focus-within:bg-secondary/80 transition-colors">
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />

            <div className="relative">
              <button
                type="button"
                onClick={() => { setShowEmojiPicker((v) => !v); setShowGifPicker(false); }}
                className={cn("h-10 w-10 shrink-0 rounded-xl ml-1 flex items-center justify-center transition-colors", showEmojiPicker ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-foreground hover:bg-white/5")}
                title="Emoji"
              >
                <Smile className="w-5 h-5" />
              </button>
              {showEmojiPicker && <EmojiPicker onSelect={handleEmojiSelect} onClose={() => setShowEmojiPicker(false)} />}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => { setShowGifPicker((v) => !v); setShowEmojiPicker(false); }}
                className={cn("h-10 w-10 shrink-0 rounded-xl flex items-center justify-center transition-colors", showGifPicker ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-foreground hover:bg-white/5")}
                title="Send GIF"
              >
                <span className="text-[11px] font-black tracking-tight">GIF</span>
              </button>
              {showGifPicker && <GifPicker onSelect={handleGifSelect} onClose={() => setShowGifPicker(false)} />}
            </div>

            <button type="button" onClick={() => fileInputRef.current?.click()} className={cn("h-10 w-10 shrink-0 rounded-xl flex items-center justify-center transition-colors", imageData ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-foreground hover:bg-white/5")} title="Attach image">
              <ImagePlus className="w-5 h-5" />
            </button>

            <button type="button" onClick={() => setShowCameraModal(true)} className="h-10 w-10 shrink-0 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors" title="Take photo">
              <Camera className="w-5 h-5" />
            </button>

            <Input
              ref={inputRef}
              value={text}
              onChange={(e) => { setText(e.target.value); if (e.target.value.length > 0) notifyTyping(); }}
              onPaste={handlePaste}
              placeholder={replyingTo ? `Reply to ${replyingTo.username}…` : imageData ? "Add a caption…" : `Message #${activeChannelInfo.label}…`}
              className="flex-1 bg-transparent border-0 focus-visible:ring-0 focus-visible:border-0 shadow-none px-2 py-3 h-auto min-h-[48px] text-[15px]"
              autoComplete="off"
              maxLength={2000}
            />

            <Button
              type="submit"
              size="icon"
              disabled={!canSend}
              className={cn("h-10 w-10 shrink-0 rounded-xl mb-1 mr-1 transition-all duration-300", canSend ? "bg-primary text-primary-foreground" : "bg-white/5 text-white/30 hover:bg-white/10")}
            >
              {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4 ml-0.5" />}
            </Button>
          </form>

          <div className="max-w-4xl mx-auto mt-2 px-2 flex justify-between items-center text-[10px] text-muted-foreground">
            <span>Enter to send · Ctrl+V to paste image</span>
            <span className={text.length > 1900 ? "text-destructive" : ""}>{text.length}/2000</span>
          </div>
        </footer>
      </div>

      {showCameraModal && (
        <CameraModal onCapture={handleCameraCapture} onClose={() => setShowCameraModal(false)} />
      )}
    </div>
  );
}
