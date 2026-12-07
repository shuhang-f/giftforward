import { NextResponse } from "next/server";
import { callMcpTool, inferKnownCategorySlug } from "@/lib/mcp";
import type { TruthConsultData, TruthLaw } from "@/lib/types";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      category?: string;
      topic?: string;
      question?: string;
      forceRefresh?: boolean;
    };

    const explicitCategory = body.category?.trim();
    const rawTopic = body.topic?.trim();
    const question = body.question?.trim();

    const inferredSlug =
      explicitCategory || (rawTopic ? inferKnownCategorySlug(rawTopic) : undefined);

    const args: Record<string, unknown> = {};
    if (inferredSlug) {
      args.category = inferredSlug;
    } else if (rawTopic) {
      args.topic = rawTopic.slice(0, 200);
    } else {
      return NextResponse.json(
        { error: "Provide category or topic" },
        { status: 400 }
      );
    }
    if (question) {
      args.question = question.slice(0, 500);
    }

    const { structured, text, trace } = await callMcpTool(
      "axioms",
      "axioms_consult",
      args,
      { useCache: true, forceRefresh: Boolean(body.forceRefresh) }
    );

    const status = String(structured.status || "error") as TruthConsultData["status"];
    const pack = (structured.pack as Record<string, unknown> | undefined) ?? {};
    const rawLaws = Array.isArray(pack.laws) ? pack.laws : [];

    const laws: TruthLaw[] = rawLaws.map((l) => {
      const obj = l as Record<string, unknown>;
      return {
        id: String(obj.id || ""),
        text: String(obj.text || ""),
        tier: String(obj.tier || "probable"),
        layer: String(obj.layer || "L1"),
      };
    });

    // Extract CONSULT_FOCUS line if present in raw text
    const focusMatch = text.match(/CONSULT_FOCUS:\s*(.+)/);

    const data: TruthConsultData = {
      status,
      category: typeof pack.category === "string" ? pack.category : undefined,
      pack_id: typeof pack.pack_id === "string" ? pack.pack_id : undefined,
      corpus_epoch:
        typeof pack.corpus_epoch === "string" ? pack.corpus_epoch : undefined,
      laws,
      reason:
        typeof structured.reason === "string" ? structured.reason : undefined,
      consultFocus: focusMatch ? focusMatch[1].trim() : undefined,
      rawText: text.slice(0, 1200),
    };

    return NextResponse.json({ data, trace });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { data: { status: "error", laws: [], reason: message }, error: message },
      { status: 500 }
    );
  }
}
