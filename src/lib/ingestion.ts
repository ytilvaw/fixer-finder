import { normalizeFilingType } from "@/lib/filings";
import type {
  IngestionRun,
  NormalizedVendorRecord,
  VendorRawRecord,
} from "@/lib/types";

export function normalizeVendorRecord(
  record: VendorRawRecord,
): NormalizedVendorRecord {
  const filingType = normalizeFilingType(record.filingType);

  if (!filingType) {
    throw new Error(`Unsupported filing type: ${record.filingType}`);
  }

  if (!record.propertyAddress.trim()) {
    throw new Error("Property address is required");
  }

  return {
    vendorRecordId: record.vendorRecordId,
    filingType,
    rawType: record.filingType,
    filingDate: record.filingDate,
    propertyAddress: record.propertyAddress.trim(),
    city: record.city?.trim() || "Unknown",
    state: "CA",
    zip: record.zip?.trim(),
    apn: record.apn?.trim(),
    sourceReference: record.sourceReference,
    sourceUrl: record.sourceUrl,
    latitude: record.latitude,
    longitude: record.longitude,
    propertyType: record.propertyType?.trim(),
  };
}

export function summarizeIngestion(records: VendorRawRecord[]): Omit<
  IngestionRun,
  "id" | "startedAt" | "completedAt"
> {
  let importedCount = 0;
  let quarantinedCount = 0;

  for (const record of records) {
    try {
      const normalized = normalizeVendorRecord(record);

      if (!normalized.zip || !normalized.apn) {
        quarantinedCount += 1;
      } else {
        importedCount += 1;
      }
    } catch {
      quarantinedCount += 1;
    }
  }

  return {
    source: "demo-vendor-santa-clara",
    status: "dry_run",
    importedCount,
    quarantinedCount,
    notes: "Dry-run summary generated from provided vendor records.",
  };
}
