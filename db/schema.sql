create table if not exists properties (
  id text primary key,
  apn text,
  property_type text,
  status text not null check (status in ('active', 'quarantined')),
  source_reference text not null,
  source_url text,
  updated_at timestamptz not null default now()
);

create table if not exists property_addresses (
  property_id text primary key references properties(id) on delete cascade,
  street1 text not null,
  city text not null,
  state text not null default 'CA',
  zip text not null,
  county text not null default 'Santa Clara',
  latitude double precision,
  longitude double precision
);

create table if not exists foreclosure_events (
  id text primary key,
  property_id text not null references properties(id) on delete cascade,
  filing_type text not null check (
    filing_type in (
      'notice_of_default',
      'lis_pendens',
      'substitution_of_trustee',
      'notice_of_trustee_sale'
    )
  ),
  filing_date date not null,
  source_reference text not null,
  source_url text,
  source_kind text not null check (
    source_kind in ('vendor', 'county_assessor', 'manual_review')
  ),
  raw_type text not null,
  created_at timestamptz not null default now()
);

create table if not exists ingestion_runs (
  id text primary key,
  started_at timestamptz not null,
  completed_at timestamptz not null,
  source text not null,
  status text not null check (status in ('success', 'failed', 'dry_run')),
  imported_count integer not null default 0,
  quarantined_count integer not null default 0,
  notes text
);

create index if not exists property_addresses_zip_idx on property_addresses(zip);
create index if not exists foreclosure_events_property_idx on foreclosure_events(property_id);
create index if not exists foreclosure_events_filing_date_idx on foreclosure_events(filing_date desc);
