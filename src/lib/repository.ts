import postgres from "postgres";

import { compareFilingPriority } from "@/lib/filings";
import { hasDatabaseUrl } from "@/lib/env";
import { SAMPLE_ADMIN_DASHBOARD, SAMPLE_PROPERTIES } from "@/lib/sample-data";
import type {
  AdminDashboard,
  ForeclosureEvent,
  IngestionRun,
  PropertyRecord,
  SearchFilters,
  SearchResult,
} from "@/lib/types";

let sqlClient: postgres.Sql | null = null;

function getSqlClient() {
  if (!hasDatabaseUrl()) {
    return null;
  }

  if (!sqlClient) {
    sqlClient = postgres(process.env.DATABASE_URL!, {
      max: 1,
      prepare: false,
    });
  }

  return sqlClient;
}

function getLatestEvent(events: ForeclosureEvent[]) {
  return [...events].sort((left, right) => {
    if (left.filingDate === right.filingDate) {
      return compareFilingPriority(left.filingType, right.filingType);
    }

    return right.filingDate.localeCompare(left.filingDate);
  })[0];
}

function toSearchResult(property: PropertyRecord): SearchResult {
  const latestEvent = getLatestEvent(property.events);

  return {
    id: property.id,
    address: property.address,
    apn: property.apn,
    propertyType: property.propertyType,
    latestEvent,
    eventCount: property.events.length,
    sourceReference: property.sourceReference,
    sourceUrl: property.sourceUrl,
    updatedAt: property.updatedAt,
  };
}

function searchFromSamples(filters: SearchFilters): SearchResult[] {
  const filingTypes = new Set(filters.filingTypes ?? []);

  return SAMPLE_PROPERTIES.filter((property) => property.status === "active")
    .filter((property) => property.address.zip === filters.zip)
    .filter((property) => {
      if (filingTypes.size === 0) {
        return true;
      }

      return property.events.some((event) => filingTypes.has(event.filingType));
    })
    .map(toSearchResult)
    .sort((left, right) => {
      if (left.latestEvent.filingDate === right.latestEvent.filingDate) {
        return compareFilingPriority(
          left.latestEvent.filingType,
          right.latestEvent.filingType,
        );
      }

      return right.latestEvent.filingDate.localeCompare(left.latestEvent.filingDate);
    });
}

async function searchFromDatabase(filters: SearchFilters): Promise<SearchResult[]> {
  const sql = getSqlClient();

  if (!sql) {
    return searchFromSamples(filters);
  }

  const rows = await sql<{
    property_id: string;
    apn: string | null;
    property_type: string | null;
    street1: string;
    city: string;
    state: "CA";
    zip: string;
    county: "Santa Clara";
    latitude: number | null;
    longitude: number | null;
    latest_event_id: string;
    latest_filing_type: SearchResult["latestEvent"]["filingType"];
    latest_filing_date: string;
    latest_raw_type: string;
    latest_source_reference: string;
    latest_source_url: string | null;
    latest_created_at: string;
    event_count: number;
    updated_at: string;
    property_source_reference: string;
    property_source_url: string | null;
  }[]>`
    with ranked_events as (
      select
        fe.id,
        fe.property_id,
        fe.filing_type,
        fe.filing_date,
        fe.raw_type,
        fe.source_reference,
        fe.source_url,
        fe.created_at,
        row_number() over (
          partition by fe.property_id
          order by fe.filing_date desc, fe.created_at desc
        ) as row_number
      from foreclosure_events fe
    ),
    event_counts as (
      select property_id, count(*)::int as event_count
      from foreclosure_events
      group by property_id
    )
    select
      p.id as property_id,
      p.apn,
      p.property_type,
      pa.street1,
      pa.city,
      pa.state,
      pa.zip,
      pa.county,
      pa.latitude,
      pa.longitude,
      re.id as latest_event_id,
      re.filing_type as latest_filing_type,
      re.filing_date::text as latest_filing_date,
      re.raw_type as latest_raw_type,
      re.source_reference as latest_source_reference,
      re.source_url as latest_source_url,
      re.created_at::text as latest_created_at,
      ec.event_count,
      p.updated_at::text as updated_at,
      p.source_reference as property_source_reference,
      p.source_url as property_source_url
    from properties p
    inner join property_addresses pa on pa.property_id = p.id
    inner join ranked_events re on re.property_id = p.id and re.row_number = 1
    inner join event_counts ec on ec.property_id = p.id
    where p.status = 'active'
      and pa.county = 'Santa Clara'
      and pa.zip = ${filters.zip}
      ${
        filters.filingTypes && filters.filingTypes.length > 0
          ? sql`and exists (
              select 1
              from foreclosure_events fe
              where fe.property_id = p.id
                and fe.filing_type in ${sql(filters.filingTypes)}
            )`
          : sql``
      }
    order by re.filing_date desc, re.created_at desc
  `;

  return rows.map((row) => ({
    id: row.property_id,
    apn: row.apn ?? undefined,
    propertyType: row.property_type ?? undefined,
    address: {
      street1: row.street1,
      city: row.city,
      state: row.state,
      zip: row.zip,
      county: row.county,
      latitude: row.latitude ?? undefined,
      longitude: row.longitude ?? undefined,
    },
    latestEvent: {
      id: row.latest_event_id,
      propertyId: row.property_id,
      filingType: row.latest_filing_type,
      filingDate: row.latest_filing_date,
      sourceReference: row.latest_source_reference,
      sourceUrl: row.latest_source_url ?? undefined,
      sourceKind: "vendor",
      rawType: row.latest_raw_type,
      createdAt: row.latest_created_at,
    },
    eventCount: row.event_count,
    sourceReference: row.property_source_reference,
    sourceUrl: row.property_source_url ?? undefined,
    updatedAt: row.updated_at,
  }));
}

export async function searchProperties(filters: SearchFilters) {
  return searchFromDatabase(filters);
}

export async function getProperty(id: string): Promise<PropertyRecord | null> {
  if (!hasDatabaseUrl()) {
    return SAMPLE_PROPERTIES.find((property) => property.id === id) ?? null;
  }

  const sql = getSqlClient();

  if (!sql) {
    return null;
  }

  const propertyRows = await sql<{
    id: string;
    apn: string | null;
    property_type: string | null;
    status: PropertyRecord["status"];
    source_reference: string;
    source_url: string | null;
    updated_at: string;
    street1: string;
    city: string;
    state: "CA";
    zip: string;
    county: "Santa Clara";
    latitude: number | null;
    longitude: number | null;
  }[]>`
    select
      p.id,
      p.apn,
      p.property_type,
      p.status,
      p.source_reference,
      p.source_url,
      p.updated_at::text,
      pa.street1,
      pa.city,
      pa.state,
      pa.zip,
      pa.county,
      pa.latitude,
      pa.longitude
    from properties p
    inner join property_addresses pa on pa.property_id = p.id
    where p.id = ${id}
    limit 1
  `;

  if (propertyRows.length === 0) {
    return null;
  }

  const eventRows = await sql<{
    id: string;
    property_id: string;
    filing_type: ForeclosureEvent["filingType"];
    filing_date: string;
    source_reference: string;
    source_url: string | null;
    source_kind: ForeclosureEvent["sourceKind"];
    raw_type: string;
    created_at: string;
  }[]>`
    select
      id,
      property_id,
      filing_type,
      filing_date::text,
      source_reference,
      source_url,
      source_kind,
      raw_type,
      created_at::text
    from foreclosure_events
    where property_id = ${id}
    order by filing_date desc, created_at desc
  `;

  const row = propertyRows[0];

  return {
    id: row.id,
    apn: row.apn ?? undefined,
    propertyType: row.property_type ?? undefined,
    status: row.status,
    sourceReference: row.source_reference,
    sourceUrl: row.source_url ?? undefined,
    updatedAt: row.updated_at,
    address: {
      street1: row.street1,
      city: row.city,
      state: row.state,
      zip: row.zip,
      county: row.county,
      latitude: row.latitude ?? undefined,
      longitude: row.longitude ?? undefined,
    },
    events: eventRows.map((event) => ({
      id: event.id,
      propertyId: event.property_id,
      filingType: event.filing_type,
      filingDate: event.filing_date,
      sourceReference: event.source_reference,
      sourceUrl: event.source_url ?? undefined,
      sourceKind: event.source_kind,
      rawType: event.raw_type,
      createdAt: event.created_at,
    })),
  };
}

export async function getAdminDashboard(): Promise<AdminDashboard> {
  if (!hasDatabaseUrl()) {
    return SAMPLE_ADMIN_DASHBOARD;
  }

  const sql = getSqlClient();

  if (!sql) {
    return SAMPLE_ADMIN_DASHBOARD;
  }

  const visibleCountRows = await sql<{ count: number }[]>`
    select count(*)::int as count from properties where status = 'active'
  `;
  const quarantineRows = await sql<{
    id: string;
    apn: string | null;
    property_type: string | null;
    status: PropertyRecord["status"];
    source_reference: string;
    source_url: string | null;
    updated_at: string;
    street1: string;
    city: string;
    state: "CA";
    zip: string;
    county: "Santa Clara";
  }[]>`
    select
      p.id,
      p.apn,
      p.property_type,
      p.status,
      p.source_reference,
      p.source_url,
      p.updated_at::text,
      pa.street1,
      pa.city,
      pa.state,
      pa.zip,
      pa.county
    from properties p
    inner join property_addresses pa on pa.property_id = p.id
    where p.status = 'quarantined'
    order by p.updated_at desc
  `;
  const runRows = await sql<IngestionRun[]>`
    select
      id,
      started_at::text as "startedAt",
      completed_at::text as "completedAt",
      source,
      status,
      imported_count as "importedCount",
      quarantined_count as "quarantinedCount",
      notes
    from ingestion_runs
    order by started_at desc
    limit 10
  `;

  return {
    visibleProperties: visibleCountRows[0]?.count ?? 0,
    quarantinedProperties: quarantineRows.map((row) => ({
      id: row.id,
      apn: row.apn ?? undefined,
      propertyType: row.property_type ?? undefined,
      status: row.status,
      sourceReference: row.source_reference,
      sourceUrl: row.source_url ?? undefined,
      updatedAt: row.updated_at,
      address: {
        street1: row.street1,
        city: row.city,
        state: row.state,
        zip: row.zip,
        county: row.county,
      },
      events: [],
    })),
    runs: runRows,
  };
}

export async function recordIngestionRun(run: IngestionRun) {
  const sql = getSqlClient();

  if (!sql) {
    return run;
  }

  await sql`
    insert into ingestion_runs (
      id,
      started_at,
      completed_at,
      source,
      status,
      imported_count,
      quarantined_count,
      notes
    )
    values (
      ${run.id},
      ${run.startedAt},
      ${run.completedAt},
      ${run.source},
      ${run.status},
      ${run.importedCount},
      ${run.quarantinedCount},
      ${run.notes ?? null}
    )
  `;

  return run;
}
