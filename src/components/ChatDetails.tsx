import { useEffect, useState } from "react";
import { Notice, SmallButton } from "./ui";
import { api } from "../lib/api";
import { bytes, dateTime, END_REASONS } from "../lib/format";
import type { ChatRow, MessageMeta } from "../app/types";

type ExportMeta = { id: string; by: string; approver: string; status: string; requestedAt: string; answeredAt: string | null; downloadedAt: string | null };

const EXPORT_STATUS: Record<string, string> = {
  pending: "waiting for an answer",
  approved: "approved",
  refused: "refused",
  expired: "expired without answer",
  cancelled: "cancelled",
};

const receipt = (m: MessageMeta) => (m.readAt ? "✓✓" : m.deliveredAt ? "✓" : "·");

export function ChatDetails({ id, onDeleted }: { id: string; onDeleted: () => void }) {
  const [data, setData] = useState<{
    chat: ChatRow;
    messages: MessageMeta[];
    exports?: ExportMeta[];
  } | null>(null);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [confirmText, setConfirmText] = useState("");

  useEffect(() => {
    api<{ chat: ChatRow; messages: MessageMeta[]; exports?: ExportMeta[] }>(`/chats/${id}`)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Couldn't load this chat"));
  }, [id]);

  async function remove() {
    try {
      await api(`/chats/${id}`, {
        method: "DELETE",
        body: { confirm: confirmText },
      });
      onDeleted();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't delete");
    }
  }

  if (!data) return error ? <Notice tone="error">{error}</Notice> : null;
  const { chat, messages, exports = [] } = data;
  return (
    <aside aria-label={`Chat ${chat.label}`} className="flex flex-[1_1_340px] flex-col gap-3.5 rounded-[18px] border border-line-strong bg-panel p-5">
      <div className="flex flex-col gap-1">
        <p className="eyebrow m-0">chat</p>
        <h2 className="m-0 text-xl font-extrabold">{chat.label}</h2>
        <p className="m-0 font-mono text-xs leading-relaxed text-dim">
          started by {chat.startedBy ?? "?"} · {chat.acceptedAt ? `accepted ${dateTime(chat.acceptedAt)}` : `invited ${dateTime(chat.invitedAt)}`}
          {chat.category ? ` · ${chat.category} rules` : ""}
          {chat.endedAt
            ? ` · ended ${dateTime(chat.endedAt)} (${END_REASONS[chat.endReason ?? ""] ?? chat.endReason}${chat.endedBy ? `, ${chat.endedBy}` : ""})`
            : ""}
        </p>
      </div>
      {chat.status !== "ended" ? (
        <>
          <p className="eyebrow m-0">last messages (no content)</p>
          <div className="flex flex-col rounded-xl border border-line font-mono text-[11.5px]">
            {messages.length === 0 ? <p className="m-0 px-3 py-2.5 text-dim">No stored messages.</p> : null}
            {messages.map((m, i) => (
              <div key={m.id} className={`grid grid-cols-[1fr_auto_auto] gap-2.5 px-3 py-2 text-ink-soft ${i ? "border-t border-line" : ""}`}>
                <span className="truncate">
                  {m.from} → {m.to}
                </span>
                <span>{bytes(m.size)}</span>
                <span className={m.readAt ? "text-accent-soft" : "text-dim"}>
                  {new Date(m.sentAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}{" "}
                  {receipt(m)}
                </span>
              </div>
            ))}
          </div>
          <p className="m-0 font-mono text-[11.5px] text-dim">
            {chat.stored.count} message{chat.stored.count === 1 ? "" : "s"} stored
            {chat.stored.nextExpiry ? ` · next deleted ${dateTime(chat.stored.nextExpiry)}` : ""}
          </p>
          <p className="eyebrow m-0">exports</p>
          <div className="flex flex-col rounded-xl border border-line font-mono text-[11.5px]">
            {exports.length === 0 ? <p className="m-0 px-3 py-2.5 text-dim">No export asked.</p> : null}
            {exports.map((e, i) => (
              <div key={e.id} className={`grid grid-cols-[1fr_1.2fr_auto] gap-2.5 px-3 py-2 text-ink-soft ${i ? "border-t border-line" : ""}`}>
                <span className="truncate">
                  {e.by} → {e.approver}
                </span>
                <span className={e.status === "approved" ? "text-online" : e.status === "refused" ? "text-danger-ink" : "text-dim"}>
                  {EXPORT_STATUS[e.status] ?? e.status}
                  {e.downloadedAt ? ` · saved ${dateTime(e.downloadedAt)}` : ""}
                </span>
                <span className="text-dim">{dateTime(e.requestedAt)}</span>
              </div>
            ))}
          </div>
          <p className="m-0 text-xs leading-normal text-faint">The zip is built on the phone: its content never reaches the server.</p>
          {error ? <Notice tone="error">{error}</Notice> : null}
          {confirming ? (
            <div className="flex flex-col gap-2">
              <label className="flex flex-col gap-1.5 text-[12.5px] text-dim">
                Type “{chat.label}” to confirm
                <input
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  className="min-h-[42px] rounded-field border border-danger bg-bg px-3 font-mono text-ink outline-none"
                />
              </label>
              <div className="flex gap-2">
                <SmallButton tone="danger" disabled={confirmText !== chat.label} onClick={remove}>
                  Delete chat history
                </SmallButton>
                <SmallButton onClick={() => setConfirming(false)}>Cancel</SmallButton>
              </div>
            </div>
          ) : (
            <SmallButton tone="danger" onClick={() => setConfirming(true)}>
              Delete chat history
            </SmallButton>
          )}
          <p className="m-0 text-xs leading-normal text-faint">Deletes every stored message and ends the chat for both. Logged in the activity log.</p>
        </>
      ) : (
        <p className="m-0 text-sm text-dim">Ended: its messages and keys were deleted. This record disappears 30 days after the end.</p>
      )}
    </aside>
  );
}
