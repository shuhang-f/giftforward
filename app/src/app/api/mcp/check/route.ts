import { NextResponse } from "next/server";
import { callMcpTool } from "@/lib/mcp";
import type { AxiomsCheckClaim, AxiomsCheckData } from "@/lib/types";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      claim?: string;
      checkId?: string;
    };

    const args: Record<string, unknown> = {};
    if (body.checkId?.trim()) {
      args.check_id = body.checkId.trim();
    } else if (body.claim?.trim()) {
      args.claim = body.claim.trim().slice(0, 6000);
    } else {
      return NextResponse.json(
        { error: "Provide either claim or checkId" },
        { status: 400 }
      );
    }

    const { structured, trace } = await callMcpTool(
      "axioms",
      "axioms_check",
      args,
      { useCache: Boolean(body.claim) && !body.checkId }
    );

    const rawClaims = Array.isArray(structured.claims) ? structured.claims : [];
    const claims: AxiomsCheckClaim[] = rawClaims.map((c, idx) => {
      const obj = c as Record<string, unknown>;
      return {
        index: typeof obj.index === "number" ? obj.index : idx,
        text: String(obj.text || ""),
        state: String(obj.state || "unknown"),
        plain_truth:
          typeof obj.plain_truth === "string" ? obj.plain_truth : null,
        tier: typeof obj.tier === "string" ? obj.tier : null,
        what_would_change:
          typeof obj.what_would_change === "string"
            ? obj.what_would_change
            : null,
        reason: typeof obj.reason === "string" ? obj.reason : null,
        graded_at: typeof obj.graded_at === "string" ? obj.graded_at : null,
        decided_by: typeof obj.decided_by === "string" ? obj.decided_by : null,
      };
    });

    const data: AxiomsCheckData = {
      status: String(structured.status || "error") as AxiomsCheckData["status"],
      checkId:
        typeof structured.check_id === "string"
          ? structured.check_id
          : undefined,
      retryAfterMs:
        typeof structured.retry_after_ms === "number"
          ? structured.retry_after_ms
          : undefined,
      claims,
      gradedAt:
        typeof structured.graded_at === "string"
          ? structured.graded_at
          : undefined,
      reason:
        typeof structured.reason === "string" ? structured.reason : undefined,
    };

    return NextResponse.json({ data, trace });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Check failed";
    return NextResponse.json(
      { data: { status: "error", claims: [], reason: message }, error: message },
      { status: 500 }
    );
  }
}
