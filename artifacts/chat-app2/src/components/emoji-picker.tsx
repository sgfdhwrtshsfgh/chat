import { useEffect, useRef } from "react";
import { cn } from "@/components/ui";

const EMOJI_GROUPS = [
  {
    label: "Faces",
    emojis: ["😀","😁","😂","🤣","😊","😍","🥰","😎","🤔","😅","😭","😤","😡","🥳","😇","🤯","😴","😱","😏","🙄","😬","🫡","🤗","🥺","😢","😳","🤢","😈"],
  },
  {
    label: "Gestures",
    emojis: ["👍","👎","👋","🙌","👏","💪","🤝","✌️","🤞","🫶","🤙","🙏","👌","🤘","☝️","👆","👇","👉","👈","🫰"],
  },
  {
    label: "Hearts",
    emojis: ["❤️","🧡","💛","💚","💙","💜","🖤","🤍","💔","💕","💖","💗","💓","💞","❤️‍🔥"],
  },
  {
    label: "Symbols",
    emojis: ["🔥","⚡","✨","💫","🎉","🎊","🎈","💯","🌟","🌈","🚀","💡","💎","🏆","🎵","🎶","👀","💀","🤡","👻","💩","🌍","⭐","🌙","☀️","🌊"],
  },
  {
    label: "Food",
    emojis: ["🍕","🍔","🍺","☕","🌮","🍣","🍜","🍿","🍩","🎂","🍓","🍑","🍦","🧋"],
  },
  {
    label: "Animals",
    emojis: ["🐶","🐱","🐼","🦊","🦁","🐸","🦄","🐺","🐻","🐯","🦋","🐙","🦈","🐳"],
  },
];

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
  onClose: () => void;
}

export function EmojiPicker({ onSelect, onClose }: EmojiPickerProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="absolute bottom-full mb-2 left-0 z-50 w-72 max-h-72 overflow-y-auto bg-card border border-border/60 rounded-2xl shadow-2xl shadow-black/40 p-3"
    >
      {EMOJI_GROUPS.map((group) => (
        <div key={group.label} className="mb-3 last:mb-0">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 px-1">
            {group.label}
          </p>
          <div className="flex flex-wrap gap-0.5">
            {group.emojis.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => onSelect(emoji)}
                className={cn(
                  "text-xl leading-none p-1.5 rounded-lg hover:bg-secondary transition-colors",
                  "focus:outline-none focus:bg-secondary"
                )}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
