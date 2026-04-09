import { NextResponse } from "next/server";
import { z } from "zod";

import { searchProperties } from "@/lib/repository";
import { FILING_TYPES } from "@/lib/types";

const searchSchema = z.object({
  zip: z.string().regex(/^\d{5}$/, "ZIP code must be 5 digits"),
  filingTypes: z.array(z.enum(FILING_TYPES)).optional(),
});

export async function POST(request: Request) {
  const payload = searchSchema.safeParse(await request.json());

  if (!payload.success) {
    return NextResponse.json(
      { error: payload.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }

  const results = await searchProperties(payload.data);
  return NextResponse.json({ results });
}
