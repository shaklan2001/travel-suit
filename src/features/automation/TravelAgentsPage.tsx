import Link from "next/link";
import { PROCESSES } from "../../data/book";
import { identityOf } from "../../data/team";
import { AUTONOMY_LABELS, type AgentCard, type ProcessModule } from "../../data/types";
import { WorkerAvatar } from "../../components/ui/WorkerAvatar";

const ALL_AGENTS = PROCESSES.flatMap((processModule) => processModule.agents);
/** One face per person, even when a person covers more than one agent. */
const TEAM_FACES = Array.from(new Map(ALL_AGENTS.map((agent) => [identityOf(agent).seed, identityOf(agent)])).values());

/** Every agent in the suite, by process: who they are and what they do. */
export function TravelAgentsPage() {
  const talkers = ALL_AGENTS.filter((agent) => agent.kind === "conversational").length;

  return (
    <main className="page">
      <header className="page-header">
        <p className="kicker">Your travel team</p>
        <h1>Travel Agents</h1>
        <p className="lede">
          The conversational and functional agents behind each travel process: who they are, what they do, and how far
          they go on their own.
        </p>
      </header>

      <section className="crew-banner card" aria-label="Team on shift">
        <div className="crew-banner-faces">
          {TEAM_FACES.slice(0, 14).map((identity) => (
            <span key={identity.seed} className="crew-banner-face" title={`${identity.name} · ${identity.title}`}>
              <WorkerAvatar identity={identity} size="sm" />
            </span>
          ))}
          {TEAM_FACES.length > 14 ? <span className="crew-banner-more">+{TEAM_FACES.length - 14}</span> : null}
        </div>
        <div className="crew-banner-text">
          <strong>
            <span className="crew-live-dot" aria-hidden="true" /> {ALL_AGENTS.length} agents on shift
          </strong>
          <span className="meta">
            {talkers} talk to travellers · {ALL_AGENTS.length - talkers} work the systems · {PROCESSES.length} processes
          </span>
        </div>
        <nav className="crew-jump" aria-label="Jump to a process">
          {PROCESSES.map((processModule) => (
            <a key={processModule.id} href={`#crew-${processModule.id}`} className="chip">
              {processModule.menuLabel}
            </a>
          ))}
        </nav>
      </section>

      {PROCESSES.map((processModule) => (
        <ProcessCrew key={processModule.id} processModule={processModule} />
      ))}
    </main>
  );
}

function ProcessCrew({ processModule }: { processModule: ProcessModule }) {
  const conversational = processModule.agents.filter((agent) => agent.kind === "conversational");
  const functional = processModule.agents.filter((agent) => agent.kind !== "conversational");

  return (
    <section className="crew-card card" id={`crew-${processModule.id}`}>
      <header className="crew-card-head">
        <svg className="crew-bot" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="4" y="8" width="16" height="11" rx="2.5" />
          <path d="M12 4v4M9 13h.01M15 13h.01M2 13v2M22 13v2" />
        </svg>
        <h2>
          <Link href={`/${processModule.id}`}>{processModule.menuLabel}</Link>
        </h2>
        <span className="crew-card-count">
          <span className="flow-crew-faces">
            {processModule.agents.slice(0, 5).map((agent) => (
              <WorkerAvatar key={agent.id} identity={identityOf(agent)} size="xs" />
            ))}
          </span>
          {processModule.agents.length} agents
        </span>
      </header>
      <div className="crew-card-body">
        <p className="crew-desc">{processModule.oneLiner}</p>
        {conversational.length > 0 ? <CrewGroup title="Conversational" agents={conversational} /> : null}
        {functional.length > 0 ? <CrewGroup title="Functional" agents={functional} /> : null}
      </div>
    </section>
  );
}

function CrewGroup({ title, agents }: { title: string; agents: AgentCard[] }) {
  return (
    <div className="crew-group">
      <p className="crew-group-title">{title}</p>
      <div className="crew-grid">
        {agents.map((agent) => (
          <CrewTile key={agent.id} agent={agent} />
        ))}
      </div>
    </div>
  );
}

function CrewTile({ agent }: { agent: AgentCard }) {
  const identity = identityOf(agent);
  return (
    <article className="crew-tile team-card" tabIndex={0}>
      <header className="crew-tile-head">
        <WorkerAvatar identity={identity} size="md" online />
        <div>
          <p className="crew-label">{identity.title}</p>
          <h3>{identity.name}</h3>
          <p className="meta">{agent.role}</p>
        </div>
        <span className="crew-working" aria-label="Working">
          <i />
          <i />
          <i />
        </span>
      </header>
      <p className="crew-summary">{agent.summary}</p>
      <footer className="crew-tile-foot">
        <span className={`autonomy-badge ${agent.autonomy}`}>{AUTONOMY_LABELS[agent.autonomy]}</span>
        {agent.channels.map((channel) => (
          <span className="chip channel" key={channel}>
            {channel}
          </span>
        ))}
      </footer>
    </article>
  );
}
