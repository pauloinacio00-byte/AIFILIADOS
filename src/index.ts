interface MarketplaceSearchResult {
  id: string;
  title: string;
  price: number;
  original_price: number | null;
  currency_id: string;
  permalink: string;
  thumbnail: string;
  secure_thumbnail?: string;
  category_id: string;
  condition: string;
  seller?: { id?: number; nickname?: string };
  shipping?: { free_shipping?: boolean };
  available_quantity?: number;
  sold_quantity?: number;
}

interface MarketplaceSearchOption {
  id: string;
  name: string;
}

interface MarketplaceSearchResponse {
  site_id?: string;
  query?: string;
  results?: MarketplaceSearchResult[];
  paging?: { total?: number; offset?: number; limit?: number };
  available_sorts?: MarketplaceSearchOption[];
  available_filters?: Array<{
    id: string;
    name: string;
    type?: string;
    values?: Array<{ id: string; name: string; results?: number }>;
  }>;
}

interface OfferCandidate {
  marketplace: "mercado_livre";
  itemId: string;
  title: string;
  price: number;
  originalPrice: number | null;
  discountPercent: number | null;
  currency: string;
  productUrl: string;
  imageUrl: string;
  categoryId: string;
  condition: string;
  sellerId: number | null;
  sellerName: string | null;
  freeShipping: boolean;
  availableQuantity: number | null;
  soldQuantity: number | null;
  affiliateLink: null;
  affiliateLinkStatus: "requires_user_account_link";
}

const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, OPTIONS",
  "access-control-allow-headers": "content-type",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function parseInteger(value: string | null, fallback: number): number | null {
  if (value === null || value.trim() === "") return fallback;
  if (!/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function normalize(item: MarketplaceSearchResult): OfferCandidate {
  const originalPrice =
    typeof item.original_price === "number" && item.original_price > item.price
      ? item.original_price
      : null;

  const discountPercent =
    originalPrice === null
      ? null
      : Math.round(((originalPrice - item.price) / originalPrice) * 100);

  return {
    marketplace: "mercado_livre",
    itemId: item.id,
    title: item.title,
    price: item.price,
    originalPrice,
    discountPercent,
    currency: item.currency_id,
    productUrl: item.permalink,
    imageUrl: item.secure_thumbnail ?? item.thumbnail,
    categoryId: item.category_id,
    condition: item.condition,
    sellerId: item.seller?.id ?? null,
    sellerName: item.seller?.nickname ?? null,
    freeShipping: item.shipping?.free_shipping === true,
    availableQuantity:
      typeof item.available_quantity === "number" ? item.available_quantity : null,
    soldQuantity: typeof item.sold_quantity === "number" ? item.sold_quantity : null,
    affiliateLink: null,
    affiliateLinkStatus: "requires_user_account_link",
  };
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);
    if (url.pathname === "/api/health" && request.method === "GET") {
      return json({ ok: true, service: "aifiliados", stage: "marketplace-search" });
    }

    if (url.pathname !== "/api/offers/search" || request.method !== "GET") {
      return json({ error: "not_found" }, 404);
    }

    const query = url.searchParams.get("q")?.trim() ?? "";
    if (query.length < 2 || query.length > 120) {
      return json({ error: "invalid_query", minimumLength: 2, maximumLength: 120 }, 400);
    }

    const limit = parseInteger(url.searchParams.get("limit"), 50);
    const offset = parseInteger(url.searchParams.get("offset"), 0);
    if (limit === null || limit < 1 || limit > 50) {
      return json({ error: "invalid_limit", minimum: 1, maximum: 50 }, 400);
    }
    if (offset === null || offset < 0 || offset > 1000) {
      return json({ error: "invalid_offset", minimum: 0, maximum: 1000 }, 400);
    }

    const sort = url.searchParams.get("sort");
    if (sort && !["relevance", "price_asc", "price_desc"].includes(sort)) {
      return json({ error: "invalid_sort", allowed: ["relevance", "price_asc", "price_desc"] }, 400);
    }

    const categoryId = url.searchParams.get("category")?.trim();
    const freeShipping = url.searchParams.get("free_shipping");
    if (freeShipping !== null && freeShipping !== "true" && freeShipping !== "false") {
      return json({ error: "invalid_free_shipping", allowed: ["true", "false"] }, 400);
    }

    const apiUrl = new URL("https://api.mercadolibre.com/sites/MLB/search");
    apiUrl.searchParams.set("q", query);
    apiUrl.searchParams.set("limit", String(limit));
    apiUrl.searchParams.set("offset", String(offset));
    if (categoryId) apiUrl.searchParams.set("category", categoryId);
    if (sort && sort !== "relevance") apiUrl.searchParams.set("sort", sort);
    if (freeShipping === "true") apiUrl.searchParams.set("shipping_cost", "free");

    try {
      const response = await fetch(apiUrl, {
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        return json(
          {
            error:
              response.status === 401 || response.status === 403
                ? "marketplace_auth_required"
                : "marketplace_search_failed",
            marketplaceStatus: response.status,
          },
          502,
        );
      }

      const payload = (await response.json()) as MarketplaceSearchResponse;
      const offers = (payload.results ?? []).map(normalize);

      return json({
        query,
        paging: payload.paging ?? { total: offers.length, offset, limit },
        availableSorts: payload.available_sorts ?? [],
        availableFilters: payload.available_filters ?? [],
        offers,
        affiliateLinkNotice:
          "Cada usuário deverá vincular o próprio link afiliado antes de publicar.",
      });
    } catch {
      return json({ error: "marketplace_unavailable" }, 502);
    }
  },
};
