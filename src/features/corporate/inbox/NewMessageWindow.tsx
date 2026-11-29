"use client";

import { useState } from "react";
import { Icon } from "./icons";

interface NewMessageWindowProps {
  from: string;
  /** Resolves to an error message, or null when Gmail accepted the mail. */
  onSend: (to: string, subject: string, body: string) => Promise<string | null>;
  onClose: () => void;
}

const EMAIL_PATTERN = /^[^\s@<>,;"']+@[^\s@<>,;"']+\.[^\s@<>,;"']+$/;

/** A real new message. It goes out through the connected Gmail account when you press Send. */
export function NewMessageWindow({ from, onSend, onClose }: NewMessageWindowProps) {
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const handleSend = async () => {
    if (!EMAIL_PATTERN.test(to.trim())) {
      setError("Enter one recipient email address.");
      return;
    }
    if (subject.trim().length === 0) {
      setError("Add a subject.");
      return;
    }
    if (body.trim().length === 0) {
      setError("Write the mail first.");
      return;
    }
    setIsSending(true);
    setError(null);
    const failure = await onSend(to.trim(), subject.trim(), body);
    setIsSending(false);
    if (failure) {
      setError(failure);
      return;
    }
    onClose();
  };

  return (
    <section className="gm-compose" role="dialog" aria-label="New message">
      <header className="gm-compose-head">
        <span>New message</span>
        <button type="button" className="gm-icon-button small" aria-label="Close" onClick={onClose}>
          <Icon name="close" />
        </button>
      </header>
      <label className="gm-compose-field">
        <span>From</span>
        <input value={from} readOnly />
      </label>
      <label className="gm-compose-field">
        <span>To</span>
        <input type="email" value={to} onChange={(event) => setTo(event.target.value)} placeholder="name@company.com" autoFocus />
      </label>
      <label className="gm-compose-field">
        <span className="visually-hidden">Subject</span>
        <input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Subject" maxLength={300} />
      </label>
      <textarea className="gm-compose-body" value={body} onChange={(event) => setBody(event.target.value)} aria-label="Message" />
      <footer className="gm-compose-foot">
        <button type="button" className="gm-send" onClick={() => void handleSend()} disabled={isSending}>
          {isSending ? "Sending…" : "Send"}
        </button>
        <span className="gm-compose-note" role={error ? "alert" : undefined}>
          {error ?? `Sent from ${from}.`}
        </span>
      </footer>
    </section>
  );
}
