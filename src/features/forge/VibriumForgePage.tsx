import Link from "next/link";

/** Stages Forge walks from brief → live agents and workflow. */
const FORGE_STEPS = [
  "Discovery",
  "Process definition",
  "Blueprint",
  "Create agents",
  "Build workflow",
  "Review & deploy",
] as const;

/** Coming-soon workspace: brief → agents + deployed agentic workflow. */
export function VibriumForgePage() {
  return (
    <main className="page forge-page">
      <header className="page-header forge-header">
        <div>
          <p className="kicker">Vibrium Forge · Requirement to deployed workforce</p>
          <h1>From a process brief to agents and a live workflow</h1>
          <p className="lede">
            Describe a travel process, capture the requirements, then Forge builds the agents and the
            workflow that runs them.
          </p>
        </div>
        <span className="status-pill forge-soon-pill">Coming soon</span>
      </header>

      <ol className="forge-stages" aria-label="Forge stages">
        {FORGE_STEPS.map((step, index) => (
          <li key={step} className="forge-stage card">
            <span className={index === 0 ? "forge-step-num on" : "forge-step-num"}>{index + 1}</span>
            <span className="forge-stage-label">{step}</span>
          </li>
        ))}
      </ol>

      <div className="forge-grid">
        <section className="forge-hero card">
          <span className="forge-spark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z" />
              <path d="M19 14l.8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8z" />
            </svg>
          </span>
          <h2>Coming soon</h2>
          <p>
            Paste a BRD or a short brief. Forge will draft the agent roster, the workflow, and the
            screens — then you confirm and deploy.
          </p>
          <div className="forge-actions">
            <Link href="/home" className="primary-button">
              Back to Command Center
            </Link>
            <Link href="/travel-agents" className="ghost-button">
              See Agents
            </Link>
          </div>
        </section>

        <aside className="forge-ship card">
          <h2>What will ship here</h2>
          <p className="meta">Start from a prompt or a BRD, then confirm scope before build. Agents are in scope now, not only workflows.</p>
          <ul>
            {FORGE_STEPS.map((step, index) => (
              <li key={step}>
                <span>
                  {index + 1}. {step}
                </span>
                <span className="forge-soon-tag">Soon</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </main>
  );
}
