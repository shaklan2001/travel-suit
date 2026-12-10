import Link from "next/link";

/** Coming-soon slot for onboarding real travel agents (agencies that sell packages). */
export function TravelAgencyPage() {
  return (
    <main className="page">
      <header className="page-header forge-header">
        <div>
          <p className="kicker">Travel agents · Agency onboarding</p>
          <h1>Onboard travel agents</h1>
          <p className="lede">
            Bring partner travel agents onto the suite so they can start enquiries and send packages to
            their customers. Roadmap still open.
          </p>
        </div>
        <span className="status-pill forge-soon-pill">Coming soon</span>
      </header>

      <section className="forge-hero card">
        <h2>Coming soon</h2>
        <p>
          Agent onboarding, package share, and agency follow-up will land here. This tab only holds the
          place on the suite map for now.
        </p>
        <div className="forge-actions">
          <Link href="/home" className="primary-button">
            Back to Command Center
          </Link>
        </div>
      </section>
    </main>
  );
}
