"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";

import { formatAddress, formatCount, formatDate } from "@/lib/format";
import { getFilingLabel } from "@/lib/filings";
import type { FilingType, SearchResult } from "@/lib/types";

type SearchExperienceProps = {
  initialZip?: string;
  initialResults?: SearchResult[];
};

const filingTypeOptions: { label: string; value: FilingType }[] = [
  { label: "Notice of Default", value: "notice_of_default" },
  { label: "Lis Pendens", value: "lis_pendens" },
  { label: "Substitution of Trustee", value: "substitution_of_trustee" },
  { label: "Notice of Trustee Sale", value: "notice_of_trustee_sale" },
];

export function SearchExperience({
  initialZip = "",
  initialResults = [],
}: SearchExperienceProps) {
  const [zip, setZip] = useState(initialZip);
  const [selectedFilings, setSelectedFilings] = useState<FilingType[]>([]);
  const [results, setResults] = useState<SearchResult[]>(initialResults);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setResults(initialResults);
  }, [initialResults]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      try {
        const response = await fetch("/api/search", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            zip,
            filingTypes: selectedFilings,
          }),
        });

        if (!response.ok) {
          const payload = (await response.json()) as { error?: string };
          throw new Error(payload.error || "Search failed");
        }

        const payload = (await response.json()) as { results: SearchResult[] };
        setResults(payload.results);
        window.history.replaceState({}, "", zip ? `/?zip=${zip}` : "/");
      } catch (caughtError) {
        setError(
          caughtError instanceof Error ? caughtError.message : "Search failed",
        );
      }
    });
  }

  function toggleFilingType(value: FilingType) {
    setSelectedFilings((current) =>
      current.includes(value)
        ? current.filter((entry) => entry !== value)
        : [...current, value],
    );
  }

  return (
    <div className="search-shell">
      <form className="panel search-panel" onSubmit={handleSubmit}>
        <div className="eyebrow">Santa Clara County only</div>
        <h1>Pre-foreclosure search by ZIP code</h1>
        <p className="lede">
          Search a weekly refreshed Santa Clara County dataset backed by recorder
          filings and assessor enrichment.
        </p>

        <div className="search-row">
          <label className="field">
            <span>ZIP code</span>
            <input
              value={zip}
              onChange={(event) => setZip(event.target.value)}
              inputMode="numeric"
              maxLength={5}
              placeholder="95112"
              pattern="[0-9]{5}"
              required
            />
          </label>

          <button type="submit" disabled={isPending}>
            {isPending ? "Searching..." : "Find properties"}
          </button>
        </div>

        <div className="filter-group">
          {filingTypeOptions.map((option) => (
            <label className="filter-pill" key={option.value}>
              <input
                type="checkbox"
                checked={selectedFilings.includes(option.value)}
                onChange={() => toggleFilingType(option.value)}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>

        <div className="meta-strip">
          <span>{results.length} matching properties</span>
          <span>Weekly refresh cadence</span>
          <span>No outreach/contact data in v1</span>
        </div>

        {error ? <p className="error-banner">{error}</p> : null}
      </form>

      <section className="results-column">
        {results.length === 0 ? (
          <div className="panel empty-state">
            <h2>No results yet</h2>
            <p>
              Try a Santa Clara County ZIP such as <code>95112</code>,{" "}
              <code>95050</code>, or <code>94086</code>.
            </p>
          </div>
        ) : (
          results.map((result) => (
            <article className="panel result-card" key={result.id}>
              <div className="result-card__top">
                <div>
                  <p className="result-kicker">
                    {getFilingLabel(result.latestEvent.filingType)}
                  </p>
                  <h2>{formatAddress(result.address)}</h2>
                </div>
                <div className="result-date">
                  Filed {formatDate(result.latestEvent.filingDate)}
                </div>
              </div>

              <div className="result-grid">
                <div>
                  <span className="label">APN</span>
                  <strong>{result.apn ?? "Pending match"}</strong>
                </div>
                <div>
                  <span className="label">Property type</span>
                  <strong>{result.propertyType ?? "Unknown"}</strong>
                </div>
                <div>
                  <span className="label">Activity</span>
                  <strong>{formatCount(result.eventCount, "event")}</strong>
                </div>
                <div>
                  <span className="label">Source</span>
                  <strong>{result.sourceReference}</strong>
                </div>
              </div>

              <div className="result-actions">
                <Link href={`/properties/${result.id}`}>View property</Link>
                {result.sourceUrl ? (
                  <a href={result.sourceUrl} target="_blank" rel="noreferrer">
                    Source reference
                  </a>
                ) : null}
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
