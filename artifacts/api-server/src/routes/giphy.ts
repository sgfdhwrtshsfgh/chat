import { Router, type IRouter } from "express";

const router: IRouter = Router();

// Public Giphy development key — safe to use for low-traffic apps.
// Set GIPHY_API_KEY secret to use your own key.
const GIPHY_API_KEY = process.env.GIPHY_API_KEY || "dc6zaTOxFJmzC";
const BASE = "https://api.giphy.com/v1/gifs";

interface GiphyGif {
  id: string;
  title: string;
  images: {
    fixed_height_small: { url: string };
    fixed_height: { url: string };
  };
}

function mapGif(g: GiphyGif) {
  return {
    id: g.id,
    title: g.title,
    // Used for thumbnail grid (smaller, loads fast)
    thumb: g.images.fixed_height_small?.url ?? "",
    // Used when sending — decent quality, fixed 200px height
    url: g.images.fixed_height?.url ?? "",
  };
}

router.get("/giphy/trending", async (_req, res) => {
  try {
    const params = new URLSearchParams({
      api_key: GIPHY_API_KEY,
      limit: "24",
      rating: "g",
    });
    const resp = await fetch(`${BASE}/trending?${params}`);
    const json = (await resp.json()) as { data: GiphyGif[] };
    res.json({ gifs: json.data.map(mapGif) });
  } catch {
    res.status(502).json({ error: "Failed to fetch from Giphy" });
  }
});

router.get("/giphy/search", async (req, res) => {
  const q = String(req.query.q ?? "").trim();
  if (!q) {
    res.status(400).json({ error: "q is required" });
    return;
  }
  try {
    const params = new URLSearchParams({
      api_key: GIPHY_API_KEY,
      q,
      limit: "24",
      rating: "g",
    });
    const resp = await fetch(`${BASE}/search?${params}`);
    const json = (await resp.json()) as { data: GiphyGif[] };
    res.json({ gifs: json.data.map(mapGif) });
  } catch {
    res.status(502).json({ error: "Failed to fetch from Giphy" });
  }
});

export default router;
