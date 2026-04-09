export const FILING_TYPES = [
  "notice_of_default",
  "lis_pendens",
  "substitution_of_trustee",
  "notice_of_trustee_sale",
] as const;

export type FilingType = (typeof FILING_TYPES)[number];

export type SourceKind = "vendor" | "county_assessor" | "manual_review";

export type ForeclosureEvent = {
  id: string;
  propertyId: string;
  filingType: FilingType;
  filingDate: string;
  sourceReference: string;
  sourceUrl?: string;
  sourceKind: SourceKind;
  rawType: string;
  createdAt: string;
};

export type PropertyAddress = {
  street1: string;
  city: string;
  state: "CA";
  zip: string;
  county: "Santa Clara";
  latitude?: number;
  longitude?: number;
};

export type PropertyRecord = {
  id: string;
  apn?: string;
  address: PropertyAddress;
  status: "active" | "quarantined";
  propertyType?: string;
  sourceReference: string;
  sourceUrl?: string;
  events: ForeclosureEvent[];
  updatedAt: string;
};

export type SearchResult = {
  id: string;
  address: PropertyAddress;
  apn?: string;
  propertyType?: string;
  latestEvent: ForeclosureEvent;
  eventCount: number;
  sourceReference: string;
  sourceUrl?: string;
  updatedAt: string;
};

export type SearchFilters = {
  zip: string;
  filingTypes?: FilingType[];
};

export type IngestionRun = {
  id: string;
  startedAt: string;
  completedAt: string;
  source: string;
  status: "success" | "failed" | "dry_run";
  importedCount: number;
  quarantinedCount: number;
  notes?: string;
};

export type AdminDashboard = {
  runs: IngestionRun[];
  visibleProperties: number;
  quarantinedProperties: PropertyRecord[];
};

export type VendorRawRecord = {
  vendorRecordId: string;
  filingType: string;
  filingDate: string;
  propertyAddress: string;
  city?: string;
  state?: string;
  zip?: string;
  apn?: string;
  sourceReference: string;
  sourceUrl?: string;
  latitude?: number;
  longitude?: number;
  propertyType?: string;
};

export type NormalizedVendorRecord = {
  vendorRecordId: string;
  filingType: FilingType;
  rawType: string;
  filingDate: string;
  propertyAddress: string;
  city: string;
  state: "CA";
  zip?: string;
  apn?: string;
  sourceReference: string;
  sourceUrl?: string;
  latitude?: number;
  longitude?: number;
  propertyType?: string;
};
