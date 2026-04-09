import Link from "next/link";
import { notFound } from "next/navigation";

import { formatAddress, formatDate } from "@/lib/format";
import { getFilingLabel } from "@/lib/filings";
import { getProperty } from "@/lib/repository";

type PropertyDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function PropertyDetailPage({
  params,
}: PropertyDetailPageProps) {
  const { id } = await params;
  const property = await getProperty(id);

  if (!property) {
    notFound();
  }

  return (
    <main className="detail-layout">
      <nav className="top-nav">
        <Link href="/">Back to search</Link>
        <span>/</span>
        <span>Property detail</span>
      </nav>

      <section className="panel detail-card">
        <div className="detail-card__top">
          <div>
            <p className="detail-kicker">Santa Clara County property</p>
            <h1>{formatAddress(property.address)}</h1>
          </div>
          <span className="status-chip">{property.status}</span>
        </div>

        <div className="detail-grid">
          <div>
            <span className="label">APN</span>
            <strong>{property.apn ?? "Pending assessor match"}</strong>
          </div>
          <div>
            <span className="label">Property type</span>
            <strong>{property.propertyType ?? "Unknown"}</strong>
          </div>
          <div>
            <span className="label">Last refreshed</span>
            <strong>{formatDate(property.updatedAt)}</strong>
          </div>
          <div>
            <span className="label">Record source</span>
            <strong>{property.sourceReference}</strong>
          </div>
        </div>
      </section>

      <section className="panel detail-card">
        <h2>Foreclosure event timeline</h2>
        <div className="timeline">
          {property.events.map((event) => (
            <article className="timeline-item" key={event.id}>
              <div>
                <strong>{getFilingLabel(event.filingType)}</strong>
                <p>{event.rawType}</p>
                <p>{event.sourceReference}</p>
              </div>
              <div>
                <strong>{formatDate(event.filingDate)}</strong>
                {event.sourceUrl ? (
                  <p>
                    <a
                      className="inline-link"
                      href={event.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open source reference
                    </a>
                  </p>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
