import { NextResponse } from "next/server";
import { callMcpTool } from "@/lib/mcp";
import type { SimplyCodesOffer, VerifyCodeData } from "@/lib/types";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      merchant?: string;
      promoCode?: string;
    };
    const merchant = (body.merchant || "").trim();
    const promoCode = (body.promoCode || "").trim();

    if (!merchant || !promoCode) {
      return NextResponse.json(
        { error: "Both merchant and promoCode are required" },
        { status: 400 }
      );
    }

    const { structured, trace } = await callMcpTool(
      "simplycodes",
      "verify_promo_code",
      { merchant, promo_code: promoCode },
      { useCache: true }
    );

    if (structured.refusal) {
      const data: VerifyCodeData = {
        status: "refused",
        offers: [],
        refusal: String(structured.refusal),
        capsule:
          typeof structured.message === "string"
            ? structured.message
            : `SimplyCodes refused verification: ${String(structured.refusal)}`,
      };
      return NextResponse.json({ data, trace });
    }

    const meta = (structured.meta as Record<string, unknown> | undefined) ?? {};
    const offers = Array.isArray(structured.offers)
      ? (structured.offers as SimplyCodesOffer[])
      : [];

    const data: VerifyCodeData = {
      status: "ok",
      verdict: typeof structured.verdict === "string" ? structured.verdict : "UNTESTED",
      capsule: typeof structured.capsule === "string" ? structured.capsule : undefined,
      offers,
      codeRef:
        typeof structured.code_ref === "string" ? structured.code_ref : null,
      verifiedAt:
        typeof meta.verified_at === "string" ? meta.verified_at : undefined,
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
