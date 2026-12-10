"use client";

import { Fragment, useState } from "react";
import { CORPORATE_POC_NOTE } from "../../../data/corporate-desk";
import { OUTCOME_LABELS, senderName, stripQuotedReply, type ApprovalRequest, type MailDecision, type TripFacts } from "../../../data/inbox-triage";
import { flightOptionsOf } from "../../../data/live-triage";
import type { FareRules, FleetRun } from "../../../lib/fleet/types";
import { Icon } from "./icons";
import { avatarFor, fullTime, listTime, senderAddress, snippet } from "./mail-format";
import { outcomeOf, type InboxItem, type ManagerVerdict, type SentReply } from "./useMailbox";

interface MailViewProps {
  item: InboxItem;
  caseThread: InboxItem[];
  position: { index: number; total: number };
  canSend: boolean;
  onBack: () => void;
  onStep: (direction: -1 | 1) => void;
  onOpen: (id: string) => void;
  onToggleStar: (id: string) => void;
  onResolve: (id: string, resolution: string, toastText: string) => void;
  /** Resolves to an error message, or null when the mail was sent. */
  onSendReply: (id: string, body: string) => Promise<string | null>;
  onDecideApproval: (id: string, verdict: ManagerVerdict) => void;
  /** Reads this mail again after it was left as not travel. */
  onRecheck: (id: string) => void;
}

export function MailView({
  item,
  caseThread,
  position,
  canSend,
  onBack,
  onStep,
  onOpen,
  onToggleStar,
  onResolve,
  onSendReply,
  onDecideApproval,
  onRecheck,
}: MailViewProps) {
  const { mail, decision } = item;
  const outcome = outcomeOf(item);
  const thread = caseThread.length > 0 ? caseThread : [item];

  return (
    <div className="gm-view">
      <div className="gm-toolbar">
        <button className="gm-icon-button" type="button" aria-label="Back to inbox" onClick={onBack}>
          <Icon name="back" />
        </button>
        <span className="gm-toolbar-spacer" />
        <span className="gm-count">
          {position.index + 1} of {position.total}
        </span>
        <button className="gm-icon-button" type="button" aria-label="Newer" disabled={position.index <= 0} onClick={() => onStep(-1)}>
          <Icon name="chevronLeft" />
        </button>
        <button
          className="gm-icon-button"
          type="button"
          aria-label="Older"
          disabled={position.index >= position.total - 1}
          onClick={() => onStep(1)}
        >
          <Icon name="chevronRight" />
        </button>
      </div>

      <div className="gm-view-scroll">
        <header className="gm-subject">
          <h2>{mail.subject}</h2>
          {outcome ? <span className={`gm-chip outcome-${outcome}`}>{OUTCOME_LABELS[outcome]}</span> : null}
          {decision?.caseCode ? <span className="gm-chip case">{decision.caseCode}</span> : null}
          <span className="gm-chip inbox">Inbox</span>
        </header>

        {decision ? (
          <FleetCard item={item} decision={decision} onResolve={onResolve} onDecideApproval={onDecideApproval} onRecheck={onRecheck} />
        ) : mail.outgoing ? null : (
          <section className="gm-fleet reading">
            <p className="gm-fleet-title">
              <Icon name="sparkle" /> Vibrium fleet is reading this mail…
            </p>
          </section>
        )}

        <div className="gm-thread">
          {thread.map((entry) =>
            entry.mail.id === mail.id || entry.mail.outgoing ? (
              <OpenMessage key={entry.mail.id} item={entry} onToggleStar={onToggleStar} />
            ) : (
              <CollapsedMessage key={entry.mail.id} item={entry} onOpen={onOpen} />
            ),
          )}
        </div>

        {item.sent ? <SentCard to={mail.from} sent={item.sent} /> : null}

        {decision?.draftReply && !item.resolution ? (
          <DraftReply
            key={mail.id}
            to={mail.from}
            subject={decision.live?.replySubject ?? null}
            text={decision.draftReply}
            canSend={canSend}
            onSend={(body) => onSendReply(mail.id, body)}
          />
        ) : null}
      </div>
    </div>
  );
}

function FleetCard({
  item,
  decision,
  onResolve,
  onDecideApproval,
  onRecheck,
}: {
  item: InboxItem;
  decision: MailDecision;
  onResolve: (id: string, resolution: string, toastText: string) => void;
  onDecideApproval: (id: string, verdict: ManagerVerdict) => void;
  onRecheck: (id: string) => void;
}) {
  const steps = decision.live?.steps ?? decision.preview?.steps ?? [];
  const ranCount = steps.filter((step) => step.status === "ran").length || 1;

  return (
    <section className="gm-fleet" aria-live="polite">
      <p className="gm-fleet-title">
        <Icon name="sparkle" /> Vibrium fleet · {decision.intentLabel}
      </p>
      <p className="gm-fleet-summary">{decision.summary}</p>

      {item.resolution ? (
        <div className="gm-fleet-action closed">
          <Icon name="done" />
          <span>
            <strong>Closed.</strong> {item.resolution}.
          </span>
        </div>
      ) : decision.approval ? (
        <ApprovalPanel
          request={decision.approval}
          verdict={item.approval}
          onDecide={(verdict) => onDecideApproval(item.mail.id, verdict)}
          onTicketed={() => onResolve(item.mail.id, "Ticketed on TravelOne by you", "Case marked done")}
        />
      ) : decision.humanAction ? (
        <div className="gm-fleet-action todo">
          <span>
            <strong>Your action:</strong> {decision.humanAction}
          </span>
          {!decision.draftReply ? (
            <button
              type="button"
              className="gm-text-button"
              onClick={() => onResolve(item.mail.id, "Marked done by you", "Case marked done")}
            >
              Mark as done
            </button>
          ) : null}
        </div>
      ) : (
        <div className="gm-fleet-action clear">
          <Icon name="done" />
          <span>
            <strong>No action from you.</strong>{" "}
            {decision.outcome === "waiting"
              ? "The case waits on TravelOne. The fleet continues on its own when search is connected."
              : decision.outcome === "not_travel"
                ? "Not a travel request. The mail is left as it is."
                : "Handled end to end by the fleet."}
          </span>
          {decision.outcome === "not_travel" ? (
            <button type="button" className="gm-text-button" onClick={() => onRecheck(item.mail.id)}>
              Recheck this mail
            </button>
          ) : null}
        </div>
      )}

      <ul className="gm-fleet-done">
        {decision.automated.map((step) => (
          <li key={step}>
            <Icon name="done" /> {step}
          </li>
        ))}
      </ul>

      {decision.trip ? <TripChips trip={decision.trip} /> : null}

      {decision.nextAutomatic && !item.resolution ? (
        <p className="gm-fleet-next">
          <strong>Next, without you:</strong> {decision.nextAutomatic}
        </p>
      ) : null}

      {decision.live ? <LiveDetails run={decision.live.run} /> : null}

      {steps.length > 0 ? (
        <details className="gm-fleet-steps">
          <summary>
            {ranCount} of {steps.length} agents ran
          </summary>
          <ol>
            {steps.map((step) => (
              <li key={step.key} className={step.status}>
                <span className="gm-step-status">{step.status}</span>
                <span>
                  <strong>{step.name}</strong> · {step.label}
                  <small>{step.note}</small>
                </span>
              </li>
            ))}
          </ol>
          <p className="gm-fleet-note">{decision.live ? LIVE_FLEET_NOTE : CORPORATE_POC_NOTE}</p>
        </details>
      ) : null}
    </section>
  );
}

const LIVE_FLEET_NOTE =
  "Vibrium workers read this mail. TravelOne search and revalidation run on the live booking API. Nothing is ticketed until a person approves.";

const inr = (amount: number) => `₹${Math.round(amount).toLocaleString("en-IN")}`;
const words = (value: unknown) => (typeof value === "string" ? value.replace(/_/g, " ") : "");

type TermKey = "cancel" | "reschedule" | "baggage";

/** Which terms are strictly the best on offer, so the traveller can compare options at a glance. Ties mark nothing. */
function bestTerms(all: FareRules[]): Record<TermKey, (rules: FareRules) => boolean> {
  const unique = (values: number[]) => new Set(values).size > 1;
  const cancelFees = all.map((rules) => (rules.refundable ? rules.cancellationFee : Infinity));
  const changeFees = all.map((rules) => rules.rescheduleFee);
  const bags = all.map((rules) => rules.checkInKg);
  const lowestCancel = Math.min(...cancelFees);
  const lowestChange = Math.min(...changeFees);
  const mostBag = Math.max(...bags);
  const only = (values: number[], target: number) => values.filter((value) => value === target).length === 1;
  return {
    cancel: (rules) => unique(cancelFees) && only(cancelFees, lowestCancel) && rules.refundable && rules.cancellationFee === lowestCancel,
    reschedule: (rules) => unique(changeFees) && only(changeFees, lowestChange) && rules.rescheduleFee === lowestChange,
    baggage: (rules) => unique(bags) && only(bags, mostBag) && rules.checkInKg === mostBag,
  };
}

function FareTerms({ rules, best, label }: { rules: FareRules; best: ReturnType<typeof bestTerms>; label: string }) {
  const tiles: { key: TermKey; icon: "eventBusy" | "update" | "luggage"; title: string; value: string; detail: string; good: boolean }[] = [
    {
      key: "cancel",
      icon: "eventBusy",
      title: "Cancellation",
      value: !rules.refundable ? "Non-refundable" : rules.cancellationFee === 0 ? "Free" : inr(rules.cancellationFee),
      detail: !rules.refundable ? "taxes refunded" : "fee per sector",
      good: rules.refundable && rules.cancellationFee === 0,
    },
    {
      key: "reschedule",
      icon: "update",
      title: "Reschedule",
      value: rules.rescheduleFee === 0 ? "Free" : inr(rules.rescheduleFee),
      detail: "+ fare difference",
      good: rules.rescheduleFee === 0,
    },
    {
      key: "baggage",
      icon: "luggage",
      title: "Baggage",
      value: `${rules.checkInKg} kg`,
      detail: `check-in · ${rules.cabinKg} kg cabin`,
      good: false,
    },
  ];

  return (
    <ul className="gm-terms" aria-label={`Fare rules for ${label}`}>
      {tiles.map((tile) => (
        <li key={tile.key} className={tile.good ? "good" : undefined}>
          <Icon name={tile.icon} />
          <span>
            <small>
              {tile.title}
              {best[tile.key](rules) ? <em>Best</em> : null}
            </small>
            <strong>{tile.value}</strong>
            <span>{tile.detail}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** What the workers produced beyond the headline: quoted options, fare check, booking payload, next steps. */
function LiveDetails({ run }: { run: FleetRun }) {
  const options = flightOptionsOf(run);
  const { policy, revalidation, booking, orchestration } = run;
  const questions = Array.isArray(orchestration?.clarifyingQuestions) ? (orchestration.clarifyingQuestions as string[]) : [];
  const actions = Array.isArray(orchestration?.nextActions) ? (orchestration.nextActions as string[]) : [];
  const warnings = Array.isArray(policy?.warnings) ? (policy.warnings as string[]) : [];
  const bookingErrors = Array.isArray(booking?.validationErrors) ? (booking.validationErrors as string[]) : [];
  const payload = booking?.payload as Record<string, unknown> | undefined;
  const best = bestTerms(options.flatMap((option) => (option.fareRules ? [option.fareRules] : [])));
  const inventoryCheck = readInventoryCheck(run.options?.inventoryCheck);
  const inventoryMismatches = inventoryCheck?.findings.filter((finding) => finding.status !== "match").map((finding) => finding.detail) ?? [];

  return (
    <div className="gm-live">
      {policy ? (
        <p className="gm-live-line">
          <strong>Policy:</strong> {words(policy.policyStatus) || "checked"}
          {policy.needsApprover ? " · approver needed" : ""}
          {warnings.length > 0 ? ` · ${warnings.join("; ")}` : ""}
        </p>
      ) : null}

      {inventoryCheck ? (
        <p className="gm-live-line">
          <strong>Inventory check:</strong> {inventoryCheck.matched} of {inventoryCheck.offered} match the {inventoryCheck.route} board for{" "}
          {inventoryCheck.date}
          {inventoryMismatches.length > 0 ? `. ${inventoryMismatches.join(". ")}` : ". Every quoted flight is in the list."}
        </p>
      ) : null}

      {options.length > 0 ? (
        <table className="gm-live-options" aria-label="Flight options ranked by Meera">
          <tbody>
            {options.map((option) => (
              <Fragment key={option.optionId}>
              <tr className={option.optionId === run.options?.recommendedOptionId ? "recommended" : undefined}>
                <td>
                  <strong>
                    {option.airline} {option.flightNo}
                  </strong>
                  {option.fareRules ? <span className="gm-fare-family">{option.fareRules.family} fare</span> : null}
                  <small>{option.rationale}</small>
                </td>
                <td>
                  {option.departureTime} → {option.arrivalTime}
                  {option.duration ? <small>{option.duration}</small> : null}
                </td>
                <td className="fare">
                  {inr(option.fare)}
                  {option.optionId === run.options?.recommendedOptionId ? <small>Recommended</small> : null}
                </td>
              </tr>
              {option.fareRules ? (
                <tr className={option.optionId === run.options?.recommendedOptionId ? "gm-fare-terms recommended" : "gm-fare-terms"}>
                  <td colSpan={3}>
                    <FareTerms rules={option.fareRules} best={best} label={`${option.airline} ${option.flightNo}`} />
                  </td>
                </tr>
              ) : null}
              </Fragment>
            ))}
          </tbody>
        </table>
      ) : null}

      {revalidation ? (
        <p className="gm-live-line">
          <strong>Fare check:</strong> {words(revalidation.revalidationStatus)} · {inr(Number(revalidation.quotedFare) || 0)} →{" "}
          {inr(Number(revalidation.revalidatedFare) || 0)}
          {revalidation.requiresTravellerReconfirmation ? " · traveller must reconfirm" : ""}
        </p>
      ) : null}

      {booking ? (
        <details className="gm-live-payload">
          <summary>
            Booking payload · {booking.bookingReady ? "ready for TravelOne" : `held back${bookingErrors.length ? ` (${bookingErrors.length} gaps)` : ""}`}
          </summary>
          {bookingErrors.length > 0 ? (
            <ul>
              {bookingErrors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          ) : null}
          <pre>{JSON.stringify(payload ?? {}, null, 2)}</pre>
        </details>
      ) : null}

      {questions.length > 0 ? (
        <div className="gm-live-block">
          <strong>Questions for the sender</strong>
          <ul>
            {questions.map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {actions.length > 0 ? (
        <div className="gm-live-block">
          <strong>Next actions (Kabir)</strong>
          <ol>
            {actions.map((action) => (
              <li key={action}>{action}</li>
            ))}
          </ol>
        </div>
      ) : null}
    </div>
  );
}

/** The gate before ticketing. The payload is prepared and held until the reporting manager approves this exact fare. */
function ApprovalPanel({
  request,
  verdict,
  onDecide,
  onTicketed,
}: {
  request: ApprovalRequest;
  verdict: ManagerVerdict | null;
  onDecide: (verdict: ManagerVerdict) => void;
  onTicketed: () => void;
}) {
  const facts = [
    request.traveller,
    request.route,
    request.date,
    request.flight,
    request.fare !== null ? inr(request.fare) : "",
    request.costCentre ? `Cost centre ${request.costCentre}` : "",
  ].filter(Boolean);

  return (
    <div className={`gm-approval${verdict ? ` ${verdict}` : ""}`}>
      <p className="gm-approval-title">
        <Icon name="done" /> {verdict === "approved" ? "Manager approved" : "Waiting for the reporting manager"}
      </p>
      <p className="gm-approval-facts">{facts.join(" · ")}</p>
      <p className="gm-approval-reason">{request.reason}</p>
      {verdict === "approved" ? (
        <div className="gm-approval-actions">
          <span>
            <strong>Your action:</strong> Ticket this on TravelOne with the prepared payload.
          </span>
          <button type="button" className="gm-text-button" onClick={onTicketed}>
            Mark as ticketed
          </button>
        </div>
      ) : (
        <div className="gm-approval-actions">
          <span>The payload is held. Nothing is released to TravelOne until the manager approves.</span>
          <button type="button" className="gm-send" onClick={() => onDecide("approved")}>
            Approve
          </button>
          <button type="button" className="gm-text-button" onClick={() => onDecide("rejected")}>
            Reject
          </button>
        </div>
      )}
    </div>
  );
}

const TRIP_FIELDS: { key: keyof TripFacts; label: string }[] = [
  { key: "route", label: "Route" },
  { key: "date", label: "Date" },
  { key: "cabin", label: "Cabin" },
  { key: "timing", label: "Time" },
  { key: "passengers", label: "Pax" },
  { key: "costCentre", label: "Cost centre" },
];

function TripChips({ trip }: { trip: TripFacts }) {
  return (
    <div className="gm-trip" aria-label="Trip details read by Aarav">
      {TRIP_FIELDS.map(({ key, label }) => (
        <span key={key} className={`gm-trip-chip${trip[key] ? "" : " missing"}`}>
          {label}: <b>{trip[key] ?? "missing"}</b>
        </span>
      ))}
    </div>
  );
}

/** Shows what this message adds. The history it quotes is already above it in the thread. */
function latestText(body: string): string {
  return stripQuotedReply(body) || body;
}

interface InventoryCheckView {
  route: string;
  date: string;
  offered: number;
  matched: number;
  findings: { status: string; detail: string }[];
}

/** The server's inventory score. Null when this list does not cover the trip, so nothing is claimed. */
function readInventoryCheck(value: unknown): InventoryCheckView | null {
  if (typeof value !== "object" || value === null || (value as { applies?: unknown }).applies !== true) {
    return null;
  }
  const check = value as { route?: unknown; date?: unknown; offered?: unknown; matched?: unknown; findings?: unknown };
  const findings = Array.isArray(check.findings) ? check.findings : [];
  return {
    route: typeof check.route === "string" && check.route ? check.route : "flight",
    date: typeof check.date === "string" ? check.date : "",
    offered: typeof check.offered === "number" ? check.offered : 0,
    matched: typeof check.matched === "number" ? check.matched : 0,
    findings: findings.flatMap((finding) => {
      if (typeof finding !== "object" || finding === null) {
        return [];
      }
      const row = finding as { status?: unknown; detail?: unknown };
      return typeof row.status === "string" && typeof row.detail === "string" ? [{ status: row.status, detail: row.detail }] : [];
    }),
  };
}

function OpenMessage({ item, onToggleStar }: { item: InboxItem; onToggleStar: (id: string) => void }) {
  const { mail, starred } = item;
  const avatar = avatarFor(mail.from);

  return (
    <article className="gm-message">
      <span className="gm-avatar" style={{ background: avatar.color }} aria-hidden="true">
        {avatar.initial}
      </span>
      <div className="gm-message-body">
        <div className="gm-message-head">
          <div className="gm-message-who">
            <strong>{senderName(mail.from)}</strong> <span>&lt;{senderAddress(mail.from)}&gt;</span>
            <small>
              to {mail.to || "me"}
              {mail.cc ? `, cc ${mail.cc}` : ""}
            </small>
          </div>
          <div className="gm-message-meta">
            <time dateTime={mail.receivedAt}>{fullTime(mail.receivedAt)}</time>
            {mail.outgoing ? null : (
              <button
                type="button"
                className={`gm-star${starred ? " on" : ""}`}
                aria-label={starred ? "Unstar" : "Star"}
                aria-pressed={starred}
                onClick={() => onToggleStar(mail.id)}
              >
                <Icon name={starred ? "star" : "starOutline"} />
              </button>
            )}
            {mail.sourceUrl ? (
              <a className="gm-text-button" href={mail.sourceUrl} target="_blank" rel="noopener noreferrer">
                Open in Gmail
              </a>
            ) : null}
          </div>
        </div>
        <div className="gm-message-text">{latestText(mail.body)}</div>
      </div>
    </article>
  );
}

function CollapsedMessage({ item, onOpen }: { item: InboxItem; onOpen: (id: string) => void }) {
  const { mail } = item;
  const avatar = avatarFor(mail.from);
  const outcome = outcomeOf(item);

  return (
    <button type="button" className="gm-message collapsed" onClick={() => onOpen(mail.id)}>
      <span className="gm-avatar" style={{ background: avatar.color }} aria-hidden="true">
        {avatar.initial}
      </span>
      <span className="gm-collapsed-main">
        <strong>{senderName(mail.from)}</strong>
        {outcome ? <span className={`gm-chip outcome-${outcome}`}>{OUTCOME_LABELS[outcome]}</span> : null}
        <span className="gm-row-snippet">{snippet(mail.body, 110)}</span>
      </span>
      <time dateTime={mail.receivedAt}>{listTime(mail.receivedAt)}</time>
    </button>
  );
}

function SentCard({ to, sent }: { to: string; sent: SentReply }) {
  return (
    <section className="gm-draft sent" aria-label="Reply sent by Anika">
      <div className="gm-draft-head">
        <Icon name="reply" />
        <span className="gm-draft-tag sent">Sent</span>
        <span className="gm-draft-to">{senderName(to)}</span>
        <span className="gm-draft-by">
          {sent.by === "anika" ? <Icon name="sparkle" /> : null}
          {sent.by === "anika" ? "Sent automatically by Anika" : "Sent from Gmail by you"} · <time dateTime={sent.sentAt}>{fullTime(sent.sentAt)}</time>
        </span>
      </div>
      {sent.subject ? <p className="gm-draft-subject">{sent.subject}</p> : null}
      <div className="gm-message-text sent-body">{sent.body}</div>
    </section>
  );
}

function DraftReply({
  to,
  subject,
  text,
  canSend,
  onSend,
}: {
  to: string;
  subject: string | null;
  text: string;
  canSend: boolean;
  onSend: (body: string) => Promise<string | null>;
}) {
  const [body, setBody] = useState(text);
  const [copied, setCopied] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const handleSend = async () => {
    setIsSending(true);
    setSendError(null);
    const failure = await onSend(body);
    setIsSending(false);
    setSendError(failure);
  };


  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(body);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2_000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="gm-draft" aria-label="Reply drafted by Anika">
      <div className="gm-draft-head">
        <Icon name="reply" />
        <span className="gm-draft-tag">Draft</span>
        <span className="gm-draft-to">{senderName(to)}</span>
        <span className="gm-draft-by">
          <Icon name="sparkle" /> Drafted by Anika
        </span>
      </div>
      {subject ? <p className="gm-draft-subject">{subject}</p> : null}
      <textarea
        className="gm-draft-text"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        aria-label="Reply text"
        spellCheck={false}
      />
      <div className="gm-draft-foot">
        {canSend ? (
          <button type="button" className="gm-send" onClick={() => void handleSend()} disabled={body.trim().length === 0 || isSending}>
            {isSending ? "Sending…" : "Send"}
          </button>
        ) : null}
        {sendError ? (
          <span className="gm-compose-note" role="alert">
            {sendError}
          </span>
        ) : null}
        <button type="button" className="gm-text-button" onClick={handleCopy}>
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </section>
  );
}
