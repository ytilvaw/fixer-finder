import assert from "node:assert/strict";
import test from "node:test";

import { normalizeVendorRecord, summarizeIngestion } from "@/lib/ingestion";

test("normalizeVendorRecord maps raw types into the internal taxonomy", () => {
  const normalized = normalizeVendorRecord({
    vendorRecordId: "vendor-1",
    filingType: "Notice of Trustee Sale",
    filingDate: "2026-04-07",
    propertyAddress: "1825 Monroe St",
    city: "Santa Clara",
    zip: "95050",
    apn: "224-11-039",
    sourceReference: "DOC-1",
  });

  assert.equal(normalized.filingType, "notice_of_trustee_sale");
  assert.equal(normalized.state, "CA");
});

test("summarizeIngestion quarantines records missing match-critical data", () => {
  const summary = summarizeIngestion([
    {
      vendorRecordId: "vendor-1",
      filingType: "Notice of Default",
      filingDate: "2026-04-07",
      propertyAddress: "1284 Royal Oaks Dr",
      city: "San Jose",
      zip: "95112",
      apn: "497-17-044",
      sourceReference: "DOC-1",
    },
    {
      vendorRecordId: "vendor-2",
      filingType: "Lis Pendens",
      filingDate: "2026-04-07",
      propertyAddress: "Unknown Match",
      city: "San Jose",
      sourceReference: "DOC-2",
    },
  ]);

  assert.equal(summary.importedCount, 1);
  assert.equal(summary.quarantinedCount, 1);
});
