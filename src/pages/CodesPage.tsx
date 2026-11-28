import { useCallback, useEffect, useState } from "react";
import { Notice, SmallButton, StatusBadge, Table } from "../components/ui";
import { api } from "../lib/api";
import { dateTime } from "../lib/format";

type CodeRow = {
  id: string;
  username: string | null;
  email: string | null;
  purpose: "login" | "admin-login" | "email-change" | "admin-reset";
  code: string;
  status: "active" | "used" | "expired" | "superseded";
  sentAt: string;
  expiresAt: string | null;
  usedAt: string | null;
};

const PURPOSES: [string, string][] = [
  ["", "All purposes"],
  ["login", "App sign-in"],
  ["admin-login", "Backoffice sign-in"],
  ["email-change", "Email change"],
  ["admin-reset", "Access reset"],
];
const PURPOSE_LABEL: Record<string, string> = Object.fromEntries(PURPOSES.slice(1));

const STATUSES: [string, string][] = [
  ["", "Any status"],
  ["active", "Active"],
  ["used", "Used"],
  ["expired", "Expired"],
  ["superseded", "Replaced"],
];

// Map a code status onto the shared StatusBadge colours.
const STATUS_AS: Record<string, string> = { active: "pending", used: "approved", expired: "rejected", superseded: "rejected" };

/**
 * Every one-time code the system has sent to a client — the actual digits, newest first.
 * Filter by purpose, status or client. Codes are shown in clear text (owner's choice).
 */
export function CodesPage() {
  const [codes, setCodes] = useState<CodeRow[] | null>(null);
  const [more, setMore] = useState(false);
  const [purpose, setPurpose] = useState("");
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [error, setError] = useState("");

  const query = (before?: string) =>
    new URLSearchParams({
      ...(purpose ? { purpose } : {}),
      ...(status ? { status } : {}),
      ...(q.trim() ? { q: q.trim() } : {}),
      ...(before ? { before } : {}),
    }).toString();

  const load = useCallback(
    async (before?: string) => {
      try {
        const r = await api<{ codes: CodeRow[]; more: boolean }>(`/codes?${query(before)}`);
        setCodes((list) => (before && list ? [...list, ...r.codes] : r.codes));
        setMore(r.more);
        setError("");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't load the codes");
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [purpose, status, q],
  );
  useEffect(() => {
    const t = setTimeout(() => void load(), q ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  const field = "min-h-[42px] rounded-field border border-line-strong bg-panel px-3 text-sm text-ink outline-none focus:border-accent";
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[28px] font-extrabold tracking-[-0.02em]">Codes sent</h1>
        <p className="m-0 text-[13.5px] text-dim">Every one-time code sent to a client, newest first. The digits are shown in clear text.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <label className="flex flex-[0_1_200px]">
          <span className="sr-only">Purpose</span>
          <select value={purpose} onChange={(e) => setPurpose(e.target.value)} className={`${field} w-full`}>
            {PURPOSES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-[0_1_160px]">
          <span className="sr-only">Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${field} w-full`}>
            {STATUSES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-[1_1_220px]">
          <span className="sr-only">Search a client</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search username or email" className={`${field} w-full`} />
        </label>
      </div>
      {error ? <Notice tone="error">{error}</Notice> : null}
      <Table head={["Sent", "Client", "Purpose", "Code", "Status", "Used / expires"]} minWidth={820}>
        {codes?.length === 0 ? (
          <tr>
            <td colSpan={6} className="text-dim">
              No codes match.
            </td>
          </tr>
        ) : null}
        {codes?.map((c) => (
          <tr key={c.id}>
            <td className="whitespace-nowrap font-mono text-xs text-dim">{dateTime(c.sentAt)}</td>
            <td>
              <div className="font-bold text-ink">{c.username ?? "—"}</div>
              <div className="text-xs text-dim">{c.email ?? ""}</div>
            </td>
            <td className="text-ink-soft">{PURPOSE_LABEL[c.purpose] ?? c.purpose}</td>
            <td>
              <span className="select-all font-mono text-[15px] font-bold tracking-[0.18em] text-ink">{c.code}</span>
            </td>
            <td>
              <StatusBadge status={STATUS_AS[c.status] ?? c.status} />
              <span className="ml-1.5 font-mono text-[10.5px] uppercase text-faint">{c.status}</span>
            </td>
            <td className="whitespace-nowrap font-mono text-xs text-dim">
              {c.status === "used" ? `used ${dateTime(c.usedAt)}` : c.expiresAt ? `exp ${dateTime(c.expiresAt)}` : "—"}
            </td>
          </tr>
        ))}
      </Table>
      {more && codes?.length ? <SmallButton onClick={() => void load(codes[codes.length - 1]!.sentAt)}>Load older</SmallButton> : null}
    </>
  );
}
