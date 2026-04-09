import assert from "node:assert/strict";
import test from "node:test";

import { searchProperties } from "@/lib/repository";

test("searchProperties filters Santa Clara sample data by ZIP", async () => {
  const results = await searchProperties({ zip: "95050" });

  assert.equal(results.length, 1);
  assert.equal(results[0]?.address.zip, "95050");
  assert.equal(results[0]?.latestEvent.filingType, "notice_of_trustee_sale");
});

test("searchProperties excludes quarantined properties", async () => {
  const results = await searchProperties({ zip: "95110" });

  assert.equal(results.length, 0);
});
