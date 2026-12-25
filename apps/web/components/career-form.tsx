"use client";
import { useActionState, useState, type ReactNode } from "react";
import { change } from "@/lib/mutations";
export function CareerForm({
  op,
  id = "",
  children,
  label,
}: {
  op: string;
  id?: string;
  children?: ReactNode;
  label: string;
}) {
  const [msg, action, pending] = useActionState(change, "");
  return (
    <form action={action}>
      <input type="hidden" name="action" value={op} />
      <input type="hidden" name="id" value={id} />
      {children}
      <button disabled={pending}>{pending ? "Working…" : label}</button>
      <small role="status">{msg}</small>
    </form>
  );
}
export function Draft({
  initial,
  id,
  title,
  suggestions,
}: {
  initial: string;
  id: string;
  title: string;
  suggestions: { wording: string; original: string }[];
}) {
  const [text, set] = useState(initial),
    [hidden, hide] = useState<number[]>([]);
  return (
    <>
      <CareerForm op="save" id={id} label="Save new version">
        <label>
          Version name
          <input required name="title" defaultValue={title} />
        </label>
        <label>
          Resume text
          <textarea
            name="content"
            rows={22}
            required
            value={text}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <label>
          <input type="checkbox" name="approve" /> I reviewed the facts and
          approve this exact version for export.
        </label>
      </CareerForm>
      <h2>AI wording suggestions</h2>
      {suggestions.map((s, i) =>
        hidden.includes(i) ? null : (
          <article key={i}>
            <small>AI suggested · verify before approval</small>
            <p>{s.original}</p>
            <p>{s.wording}</p>
            <button
              onClick={() => {
                set(
                  text.includes(s.original)
                    ? text.replace(s.original, () => s.wording)
                    : text + "\n" + s.wording,
                );
                hide([...hidden, i]);
              }}
            >
              Use wording in draft
            </button>{" "}
            <button onClick={() => hide([...hidden, i])}>Dismiss</button>
          </article>
        ),
      )}
    </>
  );
}
