import { NextResponse } from "next/server";
import { callMcpTool } from "@/lib/mcp";
import type { CheckoutResolveData, SimplyCodesOffer } from "@/lib/types";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      merchant?: string;
      limit?: number;
    };
    const merchant = (body.merchant || "").trim();
    const limit = Math.min(Math.max(Number(body.limit) || 5, 1), 10);

    if (!merchant || merchant.length < 2) {
      return NextResponse.json(
        { error: "merchant is required" },
        { status: 400 }
      );
    }

    const { structured, trace } = await callMcpTool(
      "simplycodes",
      "axioms_resolve_checkout",
      { merchant, limit },
      { useCache: true }
    );

    const sc =
      (structured.simplycodes as Record<string, unknown> | null | undefined) ?? {};
    const m = (sc.merchant as Record<string, unknown> | undefined) ?? {};
    const meta = (sc.meta as Record<string, unknown> | undefined) ?? {};
    const offers = Array.isArray(sc.offers)
      ? (sc.offers as SimplyCodesOffer[])
      : [];

    const data: CheckoutResolveData = {
      status: String(structured.status || "ok") as CheckoutResolveData["status"],
      verdict: typeof sc.verdict === "string" ? sc.verdict : undefined,
      capsule: typeof sc.capsule === "string" ? sc.capsule : undefined,
      checkoutLink:
        typeof structured.checkout_link === "string"
          ? structured.checkout_link
          : null,
      checkoutLinkKind:
        typeof structured.checkout_link_kind === "string"
          ? structured.checkout_link_kind
          : null,
      offers,
      merchantName: typeof m.name === "string" ? m.name : merchant,
      merchantSlug: typeof m.slug === "string" ? m.slug : merchant,
      verifiedAt:
        typeof meta.verified_at === "string" ? meta.verified_at : undefined,
      ttlSeconds:
        typeof meta.ttl_seconds === "number" ? meta.ttl_seconds : null,
      expectedDecayRate:
        typeof meta.expected_decay_rate === "number"
          ? meta.expected_decay_rate
          : null,
      freshness:
        typeof meta.freshness === "string" ? meta.freshness : undefined,
      refusal:
        typeof structured.refusal === "string"
          ? structured.refusal
          : typeof sc.refusal === "string"
          ? sc.refusal
          : undefined,
      attributionNote:
        "Verified by SimplyCodes. Links are SimplyCodes reveal/affiliate links preserved verbatim.",
    };

    return NextResponse.json({ data, trace });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { data: { status: "error", offers: [], refusal: message }, error: message },
      { status: 500 }
    );
  }
}
