import { SearchExperience } from "@/components/search-experience";
import { searchProperties } from "@/lib/repository";

type HomePageProps = {
  searchParams?: Promise<{
    zip?: string;
  }>;
};

export default async function Home({ searchParams }: HomePageProps) {
  const params = (await searchParams) ?? {};
  const zip = params.zip?.trim();
  const initialResults =
    zip && /^\d{5}$/.test(zip) ? await searchProperties({ zip }) : [];

  return (
    <main className="page-shell">
      <section className="hero-copy">
        <div className="hero-copy__content">
          <p className="eyebrow">Santa Clara County pre-foreclosure finder</p>
          <h1>Find recent filings by ZIP without building a CRM first.</h1>
          <p className="lede">
            This MVP is county-scoped, property-list only, and optimized for
            weekly batch refreshes from a recorder-data vendor with county
            enrichment.
          </p>
        </div>
      </section>

      <SearchExperience initialZip={zip} initialResults={initialResults} />
    </main>
  );
}
