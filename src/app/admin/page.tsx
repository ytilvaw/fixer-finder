import Link from "next/link";

import { formatAddress, formatDate } from "@/lib/format";
import { getAdminDashboard } from "@/lib/repository";

export default async function AdminPage() {
  const dashboard = await getAdminDashboard();

  return (
    <main className="admin-layout">
      <nav className="top-nav">
        <Link href="/">Back to search</Link>
        <span>/</span>
        <span>Admin QA</span>
      </nav>

      <section className="panel admin-card">
        <div className="admin-summary">
          <div>
            <p className="eyebrow">Internal QA</p>
            <h1>Ingestion and quarantine review</h1>
          </div>
          <div className="admin-metrics">
            <div>
              <span className="label">Visible properties</span>
              <strong>{dashboard.visibleProperties}</strong>
            </div>
            <div>
              <span className="label">Quarantined</span>
              <strong>{dashboard.quarantinedProperties.length}</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="panel admin-card">
        <h2>Recent ingestion runs</h2>
        <div className="table-list">
          {dashboard.runs.map((run) => (
            <div className="table-row" key={run.id}>
              <div>
                <span className="label">Source</span>
                <strong>{run.source}</strong>
              </div>
              <div>
                <span className="label">Completed</span>
                <strong>{formatDate(run.completedAt)}</strong>
              </div>
              <div>
                <span className="label">Imported</span>
                <strong>{run.importedCount}</strong>
              </div>
              <div>
                <span className="label">Quarantined</span>
                <strong>{run.quarantinedCount}</strong>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="panel admin-card">
        <h2>Quarantined properties</h2>
        <p className="muted">
          These records are excluded from search until APN or address matching is
          resolved.
        </p>
        <div className="table-list">
          {dashboard.quarantinedProperties.map((property) => (
            <div className="table-row" key={property.id}>
              <div>
                <span className="label">Property</span>
                <strong>{formatAddress(property.address)}</strong>
              </div>
              <div>
                <span className="label">APN</span>
                <strong>{property.apn ?? "Missing"}</strong>
              </div>
              <div>
                <span className="label">Updated</span>
                <strong>{formatDate(property.updatedAt)}</strong>
              </div>
              <div>
                <span className="label">Source</span>
                <strong>{property.sourceReference}</strong>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
