import { Table, time, useSort } from "./ui";
import { ago, bytes, dateTime, END_REASONS, modeLabel, modeTone } from "../lib/format";
import type { ChatRow } from "../app/types";

export function ModeBadge({ chat }: { chat: Pick<ChatRow, "mode" | "retentionMinutes" | "status"> }) {
  return (
    <span
      className={`whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10.5px] font-bold ${modeTone(chat.mode)} ${chat.status === "invited" ? "border-dashed" : ""}`}
    >
      {modeLabel(chat)}
    </span>
  );
}

/** All chats, metadata only: message content is end-to-end encrypted and never reaches this page. */

export function ChatTable({
  rows,
  selected,
  onSelect,
  empty,
  picked,
  onPick,
}: {
  rows: ChatRow[] | null;
  selected?: string | null;
  onSelect: (id: string) => void;
  empty: string;
  picked?: Set<string>;
  onPick?: (key: string) => void;
}) {
  const { sorted, sort } = useSort(rows, [
    ...(onPick ? [null] : []),
    (c) => c.label,
    (c) => `${c.mode}-${String(c.retentionMinutes).padStart(6, "0")}`,
    (c) => c.category,
    (c) => time(c.acceptedAt ?? c.invitedAt),
    (c) => time(c.lastMessageAt),
    (c) => (c.status === "ended" ? c.messagesSent : c.stored.bytes),
  ]);
  return (
    <Table sort={sort} head={[...(onPick ? [""] : []), "Between", "Mode", "Category", "Started", "Last message", "Stored"]} minWidth={700}>
      {rows?.length === 0 ? (
        <tr>
          <td colSpan={onPick ? 7 : 6} className="text-dim">
            {empty}
          </td>
        </tr>
      ) : null}
      {sorted?.map((c) => (
        <tr
          key={c.id}
          onClick={() => onSelect(c.id)}
          className={`cursor-pointer hover:bg-raised ${selected === c.id ? "bg-raised shadow-[inset_3px_0_0_var(--color-accent)]" : ""}`}
        >
          {onPick ? (
            <td onClick={(e) => e.stopPropagation()} className="w-10">
              <input
                type="checkbox"
                aria-label={`Select ${c.label}`}
                checked={picked?.has(`chat:${c.id}`) ?? false}
                onChange={() => onPick?.(`chat:${c.id}`)}
                className="size-4 accent-[#C7707E]"
              />
            </td>
          ) : null}
          <td>
            <button type="button" className="bg-transparent p-0 text-left font-bold text-ink">
              {c.label}
            </button>
            {c.status === "ended" ? <div className="text-xs text-dim">{END_REASONS[c.endReason ?? ""] ?? c.endReason}</div> : null}
          </td>
          <td>
            <ModeBadge chat={c} />
          </td>
          <td className="text-ink-soft">{c.category ?? "—"}</td>
          <td className="font-mono text-xs text-ink-soft">{dateTime(c.acceptedAt ?? c.invitedAt)}</td>
          <td className="font-mono text-xs text-ink-soft">{c.lastMessageAt ? ago(c.lastMessageAt) : "—"}</td>
          <td className="font-mono text-xs">{c.status === "ended" ? `${c.messagesSent} sent` : `${c.stored.count} · ${bytes(c.stored.bytes)}`}</td>
        </tr>
      ))}
    </Table>
  );
}
