interface MarketplaceSearchResult {
  id: string;
  title: string;
  price: number;
  original_price: number | null;
  currency_id: string;
  permalink: string;
  thumbnail: string;
  category_id: string;
  condition: string;
  seller?: { id?: number; nickname?: string };
  shipping?: { free_shipping?: boolean };
  available_quantity?: number;
  sold_quantity?: number;
}

interface MarketplaceSearchResponse {
  site_id?: string;
  query?: string;
  results?: MarketplaceSearchResult[];
  paging?: { total?: number };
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
  affiliateLinkStatus: "requires_official_affiliate_link";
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
    imageUrl: item.thumbnail,
    categoryId: item.category_id,
    condition: item.condition,
    sellerId: item.seller?.id ?? null,
    sellerName: item.seller?.nickname ?? null,
    freeShipping: item.shipping?.free_shipping === true,
    availableQuantity:
      typeof item.available_quantity === "number" ? item.available_quantity : null,
    soldQuantity: typeof item.sold_quantity === "number" ? item.sold_quantity : null,
    affiliateLink: null,
    affiliateLinkStatus: "requires_official_affiliate_link",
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
    if (query.length < 2) {
      return json({ error: "query_too_short", minimumLength: 2 }, 400);
    }

    const apiUrl = new URL("https://api.mercadolibre.com/sites/MLB/search");
    apiUrl.searchParams.set("q", query);
    apiUrl.searchParams.set("limit", "50");

    try {
      const response = await fetch(apiUrl, {
        headers: { accept: "application/json" },
      });

      if (!response.ok) {
        return json(
          {
            error: "marketplace_search_failed",
            marketplaceStatus: response.status,
          },
          502,
        );
      }

      const payload = (await response.json()) as MarketplaceSearchResponse;
      const offers = (payload.results ?? []).map(normalize);

      return json({
        query,
        total: payload.paging?.total ?? offers.length,
        offers,
        affiliateLinkNotice:
          "Links de afiliado ainda precisam ser vinculados pelo fluxo oficial da conta.",
      });
    } catch {
      return json({ error: "marketplace_unavailable" }, 502);
    }
  },
};
