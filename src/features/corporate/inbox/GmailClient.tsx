"use client";

import { useState } from "react";
import { OUTCOME_LABELS, OUTCOME_ORDER, type MailOutcome } from "../../../data/inbox-triage";
import { ComposeWindow } from "./ComposeWindow";
import { NewMessageWindow } from "./NewMessageWindow";
import { ProviderMark } from "./ConnectPanel";
import { Icon } from "./icons";
import { MailList, type Conversation } from "./MailList";
import { MailView } from "./MailView";
import { outcomeOf, PROVIDER_LABELS, type InboxItem, type useMailbox } from "./useMailbox";

type Mailbox = ReturnType<typeof useMailbox>;
type NavView = "inbox" | "starred" | MailOutcome;

const MOBILE_QUERY = "(max-width: 980px)";

/** A Gmail-shaped client over the desk mailbox, so the desk sees the inbox it already knows. */
export function GmailClient({ mailbox }: { mailbox: Mailbox }) {
  const [view, setView] = useState<NavView>("inbox");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [navMobileOpen, setNavMobileOpen] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const isDemo = mailbox.source === "demo";
  // One row per Gmail thread. The replies you sent, and the earlier mails in a chain, open inside that row.
  const conversations = conversationsOf(mailbox.items);
  const visible = conversations.filter(
    (conversation) => matchesConversation(conversation, view) && conversationMatchesQuery(conversation, mailbox.items, query),
  );
  const openItem = openId ? mailbox.items.find((item) => item.mail.id === openId) ?? null : null;
  const openIndex = openItem ? visible.findIndex((conversation) => conversation.item.mail.threadKey === openItem.mail.threadKey) : -1;
  const caseCode = openItem?.decision?.caseCode;
  // The whole conversation, oldest first: the Gmail thread, plus any mail the desk linked to the same case.
  const caseThread = openItem
    ? mailbox.items
        .filter((item) => item.mail.threadKey === openItem.mail.threadKey || (caseCode && item.decision?.caseCode === caseCode))
        .reverse()
    : [];

  const open = (id: string) => {
    setOpenId(id);
    const threadKey = mailbox.items.find((item) => item.mail.id === id)?.mail.threadKey;
    // Opening a conversation marks every received mail in it as read, so the row stops showing as unread.
    mailbox.items
      .filter((item) => item.mail.threadKey === threadKey && !item.mail.outgoing && !item.read)
      .forEach((item) => mailbox.markRead(item.mail.id));
  };

  const choose = (next: NavView) => {
    setView(next);
    setOpenId(null);
    setNavMobileOpen(false);
  };

  const toggleNav = () => {
    if (window.matchMedia(MOBILE_QUERY).matches) {
      setNavMobileOpen((current) => !current);
    } else {
      setNavCollapsed((current) => !current);
    }
  };

  const step = (direction: -1 | 1) => {
    const next = visible[openIndex + direction];
    if (next) {
      open(next.item.mail.id);
    }
  };

  const unread = conversations.filter((conversation) => conversation.unread).length;
  const countFor = (outcome: MailOutcome) => conversations.filter((conversation) => outcomeOf(conversation.item) === outcome).length;
  const reading = conversations.filter((conversation) => conversation.item.decision === null).length;

  return (
    <div className={`gm${navCollapsed ? " nav-collapsed" : ""}${navMobileOpen ? " nav-mobile-open" : ""}`}>
      <header className="gm-top">
        <button className="gm-icon-button" type="button" aria-label="Main menu" onClick={toggleNav}>
          <Icon name="menu" />
        </button>
        <span className="gm-brand">
          <ProviderMark provider={mailbox.provider} />
          {PROVIDER_LABELS[mailbox.provider].name}
        </span>
        <label className="gm-search">
          <Icon name="search" />
          <span className="visually-hidden">Search mail</span>
          <input
            type="search"
            placeholder="Search mail"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpenId(null);
            }}
          />
          {query ? (
            <button className="gm-icon-button small" type="button" aria-label="Clear search" onClick={() => setQuery("")}>
              <Icon name="close" />
            </button>
          ) : null}
        </label>
        <div className="gm-top-right">
          {reading > 0 ? (
            <span className="gm-reading">
              <Icon name="sparkle" /> Fleet reading {reading}
            </span>
          ) : null}
                    <div className="gm-account">
            <button
              type="button"
              className="gm-avatar account"
              aria-label={`Account ${mailbox.mailboxAddress ?? ""}`}
              aria-expanded={accountOpen}
              onClick={() => setAccountOpen((current) => !current)}
            >
              {(mailbox.mailboxAddress ?? "?")[0].toUpperCase()}
            </button>
            {accountOpen ? (
              <div className="gm-account-menu">
                <strong>Corporate travel desk</strong>
                <span>{mailbox.mailboxAddress}</span>
                <small>Connected through {PROVIDER_LABELS[mailbox.provider].via}{isDemo ? ", demo mailbox" : ". Reads your inbox and sends only when you press Send"}.</small>
                <button
                  type="button"
                  className="gm-outline-button"
                  onClick={() => {
                    setAccountOpen(false);
                    void mailbox.disconnect();
                  }}
                >
                  Disconnect
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <nav className="gm-nav" aria-label="Mail folders">
        {isDemo || mailbox.source === "gmail" ? (
          <button type="button" className="gm-compose-button" onClick={() => setComposeOpen(true)}>
            <Icon name="edit" />
            <span>Compose</span>
          </button>
        ) : null}
        <NavItem icon="inbox" label="Inbox" count={unread} bold active={view === "inbox"} onClick={() => choose("inbox")} />
        <NavItem
          icon="starOutline"
          label="Starred"
          count={conversations.filter((conversation) => conversation.starred).length}
          active={view === "starred"}
          onClick={() => choose("starred")}
        />
        <p className="gm-nav-heading">Fleet labels</p>
        {OUTCOME_ORDER.map((outcome) => (
          <NavItem
            key={outcome}
            icon="label"
            iconClass={`label-${outcome}`}
            label={OUTCOME_LABELS[outcome]}
            count={countFor(outcome)}
            active={view === outcome}
            onClick={() => choose(outcome)}
          />
        ))}
      </nav>
      {navMobileOpen ? <button className="gm-scrim" type="button" aria-label="Close menu" onClick={() => setNavMobileOpen(false)} /> : null}

      <main className="gm-main">
        {openItem ? (
          <MailView
            item={openItem}
            caseThread={caseThread}
            position={{ index: Math.max(openIndex, 0), total: Math.max(visible.length, 1) }}
            canSend
            onSendReply={mailbox.sendReply}
            onBack={() => setOpenId(null)}
            onStep={step}
            onOpen={open}
            onToggleStar={mailbox.toggleStar}
            onResolve={mailbox.resolve}
            onDecideApproval={mailbox.decideApproval}
            onRecheck={mailbox.recheck}
          />
        ) : (
          <MailList
            conversations={visible}
            emptyText={emptyText(conversations.length, query)}
            canRefresh={mailbox.source === "gmail"}
            refreshing={mailbox.checking}
            onRefresh={() => void mailbox.checkNow()}
            onOpen={open}
            onToggleStar={mailbox.toggleStar}
          />
        )}
      </main>

      {composeOpen && mailbox.mailboxAddress && isDemo ? (
        <ComposeWindow
          mailboxAddress={mailbox.mailboxAddress}
          onDeliver={mailbox.deliverTestMail}
          onClose={() => setComposeOpen(false)}
        />
      ) : null}
      {composeOpen && mailbox.mailboxAddress && !isDemo ? (
        <NewMessageWindow from={mailbox.mailboxAddress} onSend={mailbox.sendNew} onClose={() => setComposeOpen(false)} />
      ) : null}

      {mailbox.toast ? (
        <div className="gm-toast" role="status">
          <span>{mailbox.toast.text}</span>
          <button type="button" className="gm-icon-button small" aria-label="Dismiss" onClick={mailbox.dismissToast}>
            <Icon name="close" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

interface NavItemProps {
  icon: "inbox" | "starOutline" | "label";
  iconClass?: string;
  label: string;
  count: number;
  bold?: boolean;
  active: boolean;
  onClick: () => void;
}

function NavItem({ icon, iconClass, label, count, bold, active, onClick }: NavItemProps) {
  return (
    <button type="button" className={`gm-nav-item${active ? " active" : ""}`} aria-current={active ? "page" : undefined} onClick={onClick} title={label}>
      <Icon name={icon} className={iconClass} />
      <span className="gm-nav-label">{label}</span>
      {count > 0 ? <span className={`gm-nav-count${bold ? " bold" : ""}`}>{count}</span> : null}
    </button>
  );
}

function matchesView(item: InboxItem, view: NavView): boolean {
  if (view === "inbox") {
    return true;
  }
  if (view === "starred") {
    return item.starred;
  }
  return outcomeOf(item) === view;
}

function matchesQuery(item: InboxItem, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return true;
  }
  const { mail, decision } = item;
  return [mail.from, mail.subject, mail.body, decision?.caseCode ?? ""].some((field) => field.toLowerCase().includes(needle));
}

/**
 * One conversation per Gmail thread, in the order the newest mail arrived. Items arrive newest first, so the first
 * mail seen for a thread is its newest, and that is the one the row shows.
 */
function conversationsOf(items: InboxItem[]): Conversation[] {
  const seen = new Set<string>();
  const conversations: Conversation[] = [];
  for (const item of items) {
    if (item.mail.outgoing || seen.has(item.mail.threadKey)) {
      continue;
    }
    seen.add(item.mail.threadKey);
    const thread = items.filter((entry) => entry.mail.threadKey === item.mail.threadKey);
    conversations.push({
      item,
      messageCount: thread.length,
      unread: thread.some((entry) => !entry.mail.outgoing && !entry.read),
      starred: thread.some((entry) => entry.starred),
    });
  }
  return conversations;
}

/** A starred thread shows under Starred even when the star sits on an older message in it. */
function matchesConversation(conversation: Conversation, view: NavView): boolean {
  if (view === "starred") {
    return conversation.starred;
  }
  return matchesView(conversation.item, view);
}

/** Search matches the thread when any message in it matches, not only the newest. */
function conversationMatchesQuery(conversation: Conversation, items: InboxItem[], query: string): boolean {
  if (!query.trim()) {
    return true;
  }
  return items
    .filter((item) => item.mail.threadKey === conversation.item.mail.threadKey)
    .some((item) => matchesQuery(item, query));
}

function emptyText(total: number, query: string): string {
  if (query.trim()) {
    return "No messages matched your search.";
  }
  return total === 0 ? "Waiting for the first mail…" : "Nothing here right now.";
}
