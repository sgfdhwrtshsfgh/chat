import { useState, useEffect, useRef, useCallback } from "react";
import { Search, Loader2 } from "lucide-react";
import { cn } from "@/components/ui";

const TENOR_KEY = "LIVDSRZULELA";
const TENOR_BASE = "https://g.tenor.com/v1";

interface TenorGif {
  id: string;
  url: string;
  preview: string;
  title: string;
}

async function searchGifs(query: string): Promise<TenorGif[]> {
  const endpoint = query.trim()
    ? `${TENOR_BASE}/search?q=${encodeURIComponent(query)}&key=${TENOR_KEY}&limit=24&contentfilter=medium`
    : `${TENOR_BASE}/trending?key=${TENOR_KEY}&limit=24&contentfilter=medium`;
  const res = await fetch(endpoint);
  if (!res.ok) return [];
  const json = await res.json();
  return (json.results ?? []).map((r: any) => {
    const media = r.media?.[0] ?? {};
    return {
      id: r.id,
      url: media.gif?.url ?? media.mediumgif?.url ?? "",
      preview: media.tinygif?.url ?? media.nanogif?.url ?? media.gif?.url ?? "",
      title: r.content_description ?? r.title ?? "",
    };
  }).filter((g: TenorGif) => g.url);
}

interface GifPickerProps {
  onSelect: (gifUrl: string) => void;
  onClose: () => void;
}

export function GifPicker({ onSelect, onClose }: GifPickerProps) {
  const [query, setQuery] = useState("");
  const [gifs, setGifs] = useState<TenorGif[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async (q: string) => {
    setLoading(true);
    setError(false);
    try {
      const results = await searchGifs(q);
      setGifs(results);
      if (results.length === 0) setError(true);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load("");
  }, [load]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => load(query), 400);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, load]);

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
      style={{ maxHeight: "360px" }}
    >
      <div className="p-2.5 border-b border-border/40 flex-none">
        <div className="flex items-center gap-2 bg-secondary/60 rounded-xl px-3 py-1.5">
          <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search GIFs…"
            className="bg-transparent text-sm outline-none flex-1 text-foreground placeholder:text-muted-foreground"
          />
          {loading && <Loader2 className="w-3.5 h-3.5 text-muted-foreground animate-spin shrink-0" />}
        </div>
      </div>

      <div className="overflow-y-auto flex-1 p-2">
        {loading && gifs.length === 0 ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" />
          </div>
        ) : error ? (
          <p className="text-center text-xs text-muted-foreground py-6">No GIFs found</p>
        ) : (
          <div className="grid grid-cols-3 gap-1.5">
            {gifs.map((gif) => (
              <button
                key={gif.id}
                type="button"
                onClick={() => onSelect(gif.url)}
                className={cn(
                  "rounded-lg overflow-hidden aspect-video bg-secondary/60 hover:ring-2 hover:ring-primary transition-all",
                  "focus:outline-none focus:ring-2 focus:ring-primary"
                )}
                title={gif.title}
              >
                <img
                  src={gif.preview}
                  alt={gif.title}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="px-3 py-1.5 border-t border-border/30 flex-none">
        <p className="text-[10px] text-muted-foreground text-center">Powered by Tenor</p>
      </div>
    </div>
  );
}
