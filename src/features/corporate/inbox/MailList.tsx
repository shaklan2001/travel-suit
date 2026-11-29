"use client";

import { OUTCOME_LABELS, senderName } from "../../../data/inbox-triage";
import { Icon } from "./icons";
import { baseSubject, listTime, snippet } from "./mail-format";
import { outcomeOf, type InboxItem } from "./useMailbox";

/** One inbox row. A Gmail thread is a single row, however many messages it holds. */
export interface Conversation {
  /** The newest mail received in the thread. Opening the row opens this, and the thread shows the rest. */
  item: InboxItem;
  /** Every message in the thread, including the replies sent from this mailbox. */
  messageCount: number;
  /** True when any received mail in the thread is still unread. */
  unread: boolean;
  /** True when any message in the thread is starred. */
  starred: boolean;
}

interface MailListProps {
  conversations: Conversation[];
  emptyText: string;
  canRefresh: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  onOpen: (id: string) => void;
  onToggleStar: (id: string) => void;
}

export function MailList({ conversations, emptyText, canRefresh, refreshing, onRefresh, onOpen, onToggleStar }: MailListProps) {
  return (
    <>
      <div className="gm-toolbar">
        {canRefresh ? (
          <button className="gm-icon-button" type="button" aria-label="Refresh" onClick={onRefresh} disabled={refreshing}>
            <Icon name="refresh" />
          </button>
        ) : null}
        <span className="gm-toolbar-spacer" />
        <span className="gm-count">{conversations.length === 0 ? "0" : `1–${conversations.length} of ${conversations.length}`}</span>
      </div>

      {conversations.length === 0 ? (
        <p className="gm-empty">{emptyText}</p>
      ) : (
        <ul className="gm-rows" aria-label="Messages">
          {conversations.map((conversation) => (
            <MailRow key={conversation.item.mail.threadKey} conversation={conversation} onOpen={onOpen} onToggleStar={onToggleStar} />
          ))}
        </ul>
      )}
    </>
  );
}

function MailRow({
  conversation,
  onOpen,
  onToggleStar,
}: {
  conversation: Conversation;
  onOpen: (id: string) => void;
  onToggleStar: (id: string) => void;
}) {
  const { item, messageCount, unread, starred } = conversation;
  const { mail, decision } = item;
  const outcome = outcomeOf(item);

  return (
    <li className={`gm-row${unread ? " unread" : ""}${outcome === "not_travel" ? " dim" : ""}`}>
      <button
        type="button"
        className={`gm-star${starred ? " on" : ""}`}
        aria-label={starred ? "Unstar" : "Star"}
        aria-pressed={starred}
        onClick={() => onToggleStar(mail.id)}
      >
        <Icon name={starred ? "star" : "starOutline"} />
      </button>
      <button type="button" className="gm-row-open" onClick={() => onOpen(mail.id)}>
        <span className="gm-row-sender">
          {senderName(mail.from)}
          {messageCount > 1 ? <span className="gm-thread-count">{messageCount}</span> : null}
        </span>
        <span className="gm-row-main">
          {outcome ? (
            <span className={`gm-chip outcome-${outcome}`}>{OUTCOME_LABELS[outcome]}</span>
          ) : (
            <span className="gm-chip reading">Fleet reading…</span>
          )}
          {decision?.caseCode ? <span className="gm-chip case">{decision.caseCode}</span> : null}
          <span className="gm-row-subject">{baseSubject(mail.subject)}</span>
          <span className="gm-row-snippet"> – {snippet(mail.body)}</span>
        </span>
        <time className="gm-row-time" dateTime={mail.receivedAt}>
          {listTime(mail.receivedAt)}
        </time>
      </button>
    </li>
  );
}
