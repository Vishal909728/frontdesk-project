import Link from "next/link";
import styles from "./page.module.css";
import { listQuestions, type DashboardQuestion } from "@/lib/questions";

export const dynamic = "force-dynamic";

type DashboardPageState =
  | {
      kind: "ready";
      resolved: DashboardQuestion[];
      unresolved: DashboardQuestion[];
    }
  | {
      kind: "error";
      message: string;
    };

function formatDate(value: Date | null): string {
  if (!value) {
    return "Not yet";
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

function QuestionCard({
  question,
  submitLabel,
}: {
  question: DashboardQuestion;
  submitLabel: string;
}) {
  return (
    <article className={styles.card}>
      <div className={styles.cardHeader}>
        <div>
          <p className={styles.cardLabel}>Question</p>
          <h2>{question.question}</h2>
        </div>
        <span className={styles.badge}>
          {question.status === "resolved" ? "Resolved" : "Unresolved"}
        </span>
      </div>

      <div className={styles.metaRow}>
        <span>Created: {formatDate(question.createdAt)}</span>
        <span>Updated: {formatDate(question.updatedAt)}</span>
        <span>Resolved: {formatDate(question.resolvedAt)}</span>
      </div>

      <form action="/resolve" method="post" className={styles.form}>
        <input type="hidden" name="id" value={question.id} />
        <label className={styles.field}>
          <span>Answer</span>
          <textarea
            name="answer"
            defaultValue={question.answer}
            placeholder="Write the staff-approved answer the voice agent should use."
            rows={5}
            required
          />
        </label>
        <button type="submit" className={styles.primaryButton}>
          {submitLabel}
        </button>
      </form>
    </article>
  );
}

async function loadDashboardState(): Promise<DashboardPageState> {
  try {
    const { resolved, unresolved } = await listQuestions();
    return { kind: "ready", resolved, unresolved };
  } catch (error) {
    return {
      kind: "error",
      message:
        error instanceof Error
          ? error.message
          : "Could not load dashboard data.",
    };
  }
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; updated?: string }>;
}) {
  const params = await searchParams;
  const dashboard = await loadDashboardState();

  if (dashboard.kind === "error") {
    return (
      <div className={styles.page}>
        <main className={styles.main}>
          <header className={styles.hero}>
            <div>
              <p className={styles.eyebrow}>Frontdesk Dashboard</p>
              <h1>Salon Q&A review board</h1>
              <p className={styles.subtitle}>
                Connect this app to the same MongoDB database as `my-agent` to
                manage unresolved and resolved questions.
              </p>
            </div>
          </header>

          <div className={styles.errorPanel}>
            <h2>Dashboard setup needed</h2>
            <p>{dashboard.message}</p>
            <p>
              Add `MONGODB_URI` to `dashboard/.env.local`, then restart the Next
              app.
            </p>
          </div>
        </main>
      </div>
    );
  }

  const { resolved, unresolved } = dashboard;

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <header className={styles.hero}>
          <div>
            <p className={styles.eyebrow}>Frontdesk Dashboard</p>
            <h1>Salon Q&A review board</h1>
            <p className={styles.subtitle}>
              Review what the agent could not answer, write a staff-approved
              answer, and the voice agent will pick it up on its next refresh
              cycle.
            </p>
          </div>
          <Link href="/" className={styles.secondaryButton}>
            Refresh
          </Link>
        </header>

        {params.updated ? (
          <p className={styles.successBanner}>
            Answer saved. The agent will use the new resolution after its next
            knowledge refresh.
          </p>
        ) : null}

        {params.error ? (
          <p className={styles.errorBanner}>{params.error}</p>
        ) : null}

        <section className={styles.summaryGrid}>
          <div className={styles.summaryCard}>
            <span className={styles.summaryLabel}>Unresolved</span>
            <strong>{unresolved.length}</strong>
          </div>
          <div className={styles.summaryCard}>
            <span className={styles.summaryLabel}>Resolved</span>
            <strong>{resolved.length}</strong>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2>Needs answer</h2>
            <p>
              Questions the agent saved because it did not have a trusted answer
              yet.
            </p>
          </div>
          <div className={styles.list}>
            {unresolved.length > 0 ? (
              unresolved.map((question) => (
                <QuestionCard
                  key={question.id}
                  question={question}
                  submitLabel="Resolve question"
                />
              ))
            ) : (
              <p className={styles.emptyState}>No unresolved questions right now.</p>
            )}
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2>Resolved knowledge</h2>
            <p>
              Existing answers that the agent can already use. You can edit any
              answer here to improve future replies.
            </p>
          </div>
          <div className={styles.list}>
            {resolved.length > 0 ? (
              resolved.map((question) => (
                <QuestionCard
                  key={question.id}
                  question={question}
                  submitLabel="Update answer"
                />
              ))
            ) : (
              <p className={styles.emptyState}>
                No resolved answers have been added yet.
              </p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
