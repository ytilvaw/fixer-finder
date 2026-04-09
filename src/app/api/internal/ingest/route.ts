import { NextResponse } from "next/server";
import { z } from "zod";

import { summarizeIngestion } from "@/lib/ingestion";
import { recordIngestionRun } from "@/lib/repository";
import type { VendorRawRecord } from "@/lib/types";

const ingestionRequestSchema = z.object({
  records: z.array(
    z.object({
      vendorRecordId: z.string(),
      filingType: z.string(),
      filingDate: z.string(),
      propertyAddress: z.string(),
      city: z.string().optional(),
      state: z.string().optional(),
      zip: z.string().optional(),
      apn: z.string().optional(),
      sourceReference: z.string(),
      sourceUrl: z.string().url().optional(),
      latitude: z.number().optional(),
      longitude: z.number().optional(),
      propertyType: z.string().optional(),
    }),
  ),
});

function isAuthorized(request: Request) {
  const secret = process.env.INGESTION_SECRET;

  if (!secret) {
    return true;
  }

  const token = request.headers.get("authorization")?.replace("Bearer ", "");
  return token === secret;
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const summary = summarizeIngestion(getDemoVendorRecords());
  const now = new Date().toISOString();
  const run = await recordIngestionRun({
    id: `dry-run-${Date.now()}`,
    startedAt: now,
    completedAt: now,
    ...summary,
  });

  return NextResponse.json({
    message: "Dry-run ingestion completed.",
    run,
  });
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const payload = ingestionRequestSchema.safeParse(await request.json());

  if (!payload.success) {
    return NextResponse.json(
      { error: payload.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }

  const summary = summarizeIngestion(payload.data.records as VendorRawRecord[]);
  const now = new Date().toISOString();
  const run = await recordIngestionRun({
    id: `manual-${Date.now()}`,
    startedAt: now,
    completedAt: now,
    ...summary,
  });

  return NextResponse.json({
    message: "Records validated. Persistence hooks are ready for vendor wiring.",
    run,
  });
}

function getDemoVendorRecords(): VendorRawRecord[] {
  return [
    {
      vendorRecordId: "demo-1",
      filingType: "Notice of Default",
      filingDate: "2026-04-07",
      propertyAddress: "1284 Royal Oaks Dr",
      city: "San Jose",
      state: "CA",
      zip: "95112",
      apn: "497-17-044",
      sourceReference: "DOC-2026-0001841",
      sourceUrl: "https://example.com/records/DOC-2026-0001841",
      propertyType: "Single Family",
    },
    {
      vendorRecordId: "demo-2",
      filingType: "Lis Pendens",
      filingDate: "2026-04-06",
      propertyAddress: "Unknown Match",
      city: "San Jose",
      state: "CA",
      sourceReference: "DOC-2026-0001848",
    },
  ];
}
