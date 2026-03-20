import { useState, useEffect, useRef, useCallback } from "react";
import { Search, Loader2, X } from "lucide-react";
import { cn } from "@/components/ui";

interface Gif {
  id: string;
  title: string;
  thumb: string;
  url: string;
}

interface GifPickerProps {
  onSelect: (gifUrl: string) => void;
  onClose: () => void;
}

async function fetchGiphy(query: string): Promise<Gif[]> {
  const endpoint = query.trim()
    ? `/api/giphy/search?q=${encodeURIComponent(query)}`
    : "/api/giphy/trending";
  const res = await fetch(endpoint);
  const json = await res.json();
  return json.gifs ?? [];
}

export function GifPicker({ onSelect, onClose }: GifPickerProps) {
  const [query, setQuery] = useState("");
  const [gifs, setGifs] = useState<Gif[]>([]);
  const [loading, setLoading] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const results = await fetchGiphy(q);
      setGifs(results);
    } catch {
      setGifs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load trending on mount
  useEffect(() => {
    load("");
    inputRef.current?.focus();
  }, [load]);

  // Debounced search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => load(query), 400);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query, load]);

  // Close on outside click or Escape
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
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
      className="absolute bottom-full mb-2 left-0 z-50 w-80 bg-card border border-border/60 rounded-2xl shadow-2xl shadow-black/40 overflow-hidden flex flex-col"
      style={{ height: 360 }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 p-2.5 border-b border-border/40">
        <div className="flex-1 flex items-center gap-2 bg-secondary/60 rounded-xl px-3 py-1.5">
          <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search GIFs…"
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none min-w-0"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} className="text-muted-foreground hover:text-foreground transition-colors">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Label */}
      <div className="px-3 pt-2 pb-1">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
          {query.trim() ? `Results for "${query}"` : "Trending"}
        </p>
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-y-auto px-2 pb-2">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
          </div>
        ) : gifs.length === 0 ? (
          <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
            No GIFs found
          </div>
        ) : (
          <div className="columns-3 gap-1.5 space-y-1.5">
            {gifs.map((gif) => (
              <button
                key={gif.id}
                type="button"
                onClick={() => onSelect(gif.url)}
                className={cn(
                  "block w-full overflow-hidden rounded-lg cursor-pointer",
                  "hover:opacity-80 hover:scale-[1.02] active:scale-95 transition-all duration-150",
                  "break-inside-avoid"
                )}
                title={gif.title}
              >
                <img
                  src={gif.thumb}
                  alt={gif.title}
                  loading="lazy"
                  className="w-full h-auto block"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Giphy attribution */}
      <div className="px-3 py-1.5 border-t border-border/30 flex items-center justify-end">
        <span className="text-[10px] text-muted-foreground/50 font-medium tracking-wide">Powered by GIPHY</span>
      </div>
    </div>
  );
}
