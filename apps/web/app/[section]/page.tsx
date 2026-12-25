import Link from "next/link";
import { notFound } from "next/navigation";
import { auth, signIn, signOut } from "@/lib/auth-config";
import { database } from "@jobpilot/database";
import { categories, fields, type Category } from "@jobpilot/resume";
import { CareerForm, Draft } from "@/components/career-form";
const pages = {
  profile: "Career profile",
  upload: "Resume upload",
  library: "Resume library",
  audit: "CV audit",
  editor: "Master resume",
  history: "Version history",
  export: "Preview & export",
};
export const dynamic = "force-dynamic";
export default async function Workspace({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ id?: string; compare?: string }>;
}) {
  const { section } = await params;
  if (!Object.hasOwn(pages, section)) notFound();
  const q = await searchParams;
  const session = process.env.AUTH_SECRET ? await auth() : null;
  const owner = session?.user?.id;
  if (!owner)
    return (
      <main className="desk">
        <header>JOBPILOT / PRIVATE WORKSPACE</header>
        <h1>Career profile</h1>
        <p>
          Your originals, verified career facts and resume versions stay in your
          workspace.
        </p>
        {process.env.JOBPILOT_OWNER_EMAIL &&
        process.env.AUTH_SECRET &&
        process.env.AUTH_GOOGLE_ID &&
        process.env.AUTH_GOOGLE_SECRET ? (
          <form
            action={async () => {
              "use server";
              await signIn("google", { redirectTo: "/profile" });
            }}
          >
            <button>Continue with Google</button>
          </form>
        ) : (
          <p>
            Configure the allowed owner email, Auth.js and Google OAuth to open
            the private workspace.
          </p>
        )}
      </main>
    );
  const db = database();
  const [facts, docs, versions, jobs] = await Promise.all([
    db.resumeFact.findMany({ where: { owner }, orderBy: { category: "asc" } }),
    db.uploadedDocument.findMany({
      where: { owner },
      select: { id: true, name: true, notice: true },
      orderBy: { createdAt: "desc" },
    }),
    db.resumeVersion.findMany({
      where: { owner },
      select: {
        id: true,
        title: true,
        origin: true,
        createdAt: true,
        approved: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    db.resumeJob.findMany({
      where: { owner },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);
  const version = async (id?: string) =>
    id
      ? db.resumeVersion.findUnique({ where: { owner_id: { owner, id } } })
      : null;
  const selected = await version(q.id ?? versions[0]?.id);
  const compare = section === "history" ? await version(q.compare) : null;
  return (
    <main className="desk">
      <header>
        JOBPILOT / CAREER WORKSPACE
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/" });
          }}
        >
          <button>Sign out</button>
        </form>
      </header>
      <nav>
        {Object.entries(pages).map(([k, v]) => (
          <Link
            aria-current={section === k ? "page" : undefined}
            href={"/" + k}
            key={k}
          >
            {v}
          </Link>
        ))}
      </nav>
      <h1>{pages[section as keyof typeof pages]}</h1>
      {section === "upload" && (
        <CareerForm op="upload" label="Preserve original & extract">
          <label className="drop">
            Drop your CV here or browse
            <input type="file" name="file" accept=".pdf,.docx" required />
          </label>
          <p>
            PDF or DOCX · 4 MiB maximum. Text extraction only; originals remain
            unchanged.
          </p>
          <label>
            <input required type="checkbox" name="consent" /> I authorize
            sending the extracted text to the configured AI provider for profile
            extraction.
          </label>
        </CareerForm>
      )}
      {section === "profile" &&
        categories.map((c) => (
          <section key={c}>
            <h2>{c}</h2>
            {[...facts.filter((f) => f.category === c), null].map((f) => (
              <details key={f?.id ?? "new"}>
                <summary>
                  {f
                    ? Object.values(f.data as Record<string, string>).find(
                        Boolean,
                      ) +
                      " · " +
                      f.status.replaceAll("_", " ")
                    : "Add record"}
                </summary>
                {f?.evidence && (
                  <blockquote>
                    Original evidence: {f.evidence}{" "}
                    <a href={"/api/file/original/" + f.source}>Source</a>
                  </blockquote>
                )}
                <CareerForm op="fact" id={f?.id} label="Save record">
                  <input type="hidden" name="category" value={c} />
                  {fields[c as Category].map((k) => (
                    <label key={k}>
                      {k}
                      <textarea
                        rows={2}
                        name={k}
                        defaultValue={
                          f ? (f.data as Record<string, string>)[k] : ""
                        }
                      />
                    </label>
                  ))}
                  <label>
                    Review decision
                    <select name="status" defaultValue="NEEDS_REVIEW">
                      <option value="NEEDS_REVIEW">Needs review</option>
                      <option value="USER_VERIFIED">
                        I verified this record
                      </option>
                      <option value="REJECTED">Reject</option>
                    </select>
                  </label>
                </CareerForm>
                {f && (
                  <CareerForm op="delete" id={f.id} label="Delete record" />
                )}
              </details>
            ))}
          </section>
        ))}
      {section === "library" && (
        <>
          <h2>Original documents</h2>
          {!docs.length && <Link href="/upload">Upload your first CV</Link>}
          {docs.map((d) => (
            <article key={d.id}>
              <a href={"/api/file/original/" + d.id}>{d.name}</a>
              <p>{d.notice ?? "See processing status below."}</p>
            </article>
          ))}
          <h2>Resume versions</h2>
          {versions.map((v) => (
            <p key={v.id}>
              <Link href={"/editor?id=" + v.id}>{v.title}</Link> · {v.origin}
            </p>
          ))}
          <h2>Processing status</h2>
          <p>Refresh to check background progress.</p>
          {jobs.map((j) => (
            <article key={j.id}>
              {j.kind} · {j.state} · {j.createdAt.toLocaleString()}
              <p>{j.message}</p>
              {j.state === "failed" && (
                <CareerForm op="retry" id={j.id} label="Retry" />
              )}
            </article>
          ))}
        </>
      )}
      {section === "audit" && (
        <>
          <p>
            Scores are text-based judgments, not a particular ATS algorithm. The
            overall score is the mean of ten equally weighted categories.
          </p>
          {docs
            .filter((d) => d.notice)
            .map((d) => (
              <CareerForm
                key={d.id}
                op="audit"
                id={d.id}
                label={"Audit " + d.name}
              />
            ))}
          {jobs
            .filter((j) => j.kind === "audit")
            .map((j) => {
              const r = j.result as null | {
                overall: number;
                categories: {
                  dimension: string;
                  score: number;
                  explanation: string;
                  excerpt: string;
                }[];
                strengths: string[];
                weaknesses: string[];
                missing: string[];
                recommendations: { priority: string; action: string }[];
              };
              return (
                <section key={j.id}>
                  <h2>
                    {docs.find((d) => d.id === j.target)?.name} ·{" "}
                    {r ? `${r.overall}/100` : j.state}
                  </h2>
                  {r && (
                    <>
                      {r.categories.map((c) => (
                        <article key={c.dimension}>
                          <h3>
                            {c.dimension} · {c.score}
                          </h3>
                          <p>{c.explanation}</p>
                          <blockquote>{c.excerpt}</blockquote>
                        </article>
                      ))}
                      {(["strengths", "weaknesses", "missing"] as const).map(
                        (k) => (
                          <div key={k}>
                            <h3>{k}</h3>
                            <ul>
                              {r[k].map((x, i) => (
                                <li key={i}>{x}</li>
                              ))}
                            </ul>
                          </div>
                        ),
                      )}
                      <h3>Recommendations</h3>
                      {r.recommendations.map((x, i) => (
                        <p key={i}>
                          {x.priority}: {x.action}
                        </p>
                      ))}
                    </>
                  )}
                </section>
              );
            })}
        </>
      )}
      {section === "editor" && (
        <>
          <CareerForm
            op="optimize"
            label="Generate master from verified facts"
          />
          <CareerForm op="rewrite" label="Suggest professional wording" />
          {(() => {
            const r = jobs.find(
              (j) => j.kind === "rewrite" && j.state === "done",
            )?.result as null | {
              suggestions: { id: string; wording: string }[];
              questions: string[];
            };
            return (
              <>
                {r?.questions.map((x, i) => (
                  <p key={i}>Information requested: {x}</p>
                ))}
                <Draft
                  key={selected?.id ?? "new"}
                  id={selected?.id ?? ""}
                  title={selected?.title ?? "Master resume"}
                  initial={selected?.content ?? ""}
                  suggestions={(r?.suggestions ?? []).flatMap((s) => {
                    const f = facts.find(
                      (f) => f.id === s.id && f.status === "USER_VERIFIED",
                    );
                    return f
                      ? [
                          {
                            wording: s.wording,
                            original: Object.values(
                              f.data as Record<string, string>,
                            )
                              .filter(Boolean)
                              .join(" · "),
                          },
                        ]
                      : [];
                  })}
                />
              </>
            );
          })()}
        </>
      )}
      {section === "history" && (
        <>
          {versions.map((v) => (
            <article key={v.id}>
              <Link href={"/history?id=" + v.id}>{v.title}</Link> ·{" "}
              {v.createdAt.toLocaleString()} · {v.origin} ·{" "}
              {v.approved ? "Approved" : "Draft"}{" "}
              <Link href={"/history?id=" + selected?.id + "&compare=" + v.id}>
                Compare with selected
              </Link>
            </article>
          ))}
          {selected && (
            <>
              <div className="comparison">
                {[selected, compare].map(
                  (v, i) =>
                    v && (
                      <article key={i}>
                        <h2>{v.title}</h2>
                        <pre>{v.content}</pre>
                      </article>
                    ),
                )}
              </div>
              <CareerForm
                op="rename"
                id={selected.id}
                label="Save renamed version"
              >
                <label>
                  New name
                  <input name="title" required />
                </label>
              </CareerForm>
              <CareerForm
                op="restore"
                id={selected.id}
                label="Restore as new draft"
              />
            </>
          )}
        </>
      )}
      {section === "export" && (
        <>
          <p>Only explicitly approved versions can be exported.</p>
          {versions
            .filter((v) => v.approved)
            .map((v) => (
              <article key={v.id}>
                {v.title} ·{" "}
                <a href={"/api/file/preview/" + v.id}>Open PDF preview</a> ·{" "}
                <a href={"/api/file/pdf/" + v.id}>Download A4 PDF</a>
              </article>
            ))}
        </>
      )}
    </main>
  );
}
