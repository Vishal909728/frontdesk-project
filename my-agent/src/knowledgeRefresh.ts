import type { JobContext } from '@livekit/agents';
import { voice } from '@livekit/agents';
import { Agent } from './agent';
import { fetchResolvedKnowledgeBlock } from './resolvedKnowledge';

function refreshIntervalMs(): number {
  const raw = process.env.KNOWLEDGE_REFRESH_INTERVAL_MS ?? '10000';
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n)) return 10_000;
  return Math.min(Math.max(n, 2000), 120_000);
}

function countEntries(block: string): number {
  return (block.match(/^\d+\. Question:/gm) ?? []).length;
}

/**
 * Polls MongoDB for staff Q&A changes and calls `session.updateAgent` so new resolutions
 * apply without restarting the worker (uses LiveKit AgentSession.updateAgent).
 */
export function attachKnowledgeRefresh(opts: {
  session: voice.AgentSession;
  initialKnowledgeBlock: string;
  ctx: JobContext;
}): void {
  const { session, ctx } = opts;
  let lastBlock = opts.initialKnowledgeBlock;
  const ms = refreshIntervalMs();

  const timer = setInterval(() => {
    void (async () => {
      try {
        const next = await fetchResolvedKnowledgeBlock();
        if (next === lastBlock) return;
        lastBlock = next;
        session.updateAgent(new Agent(next));
        console.log(
          `[knowledge] live refresh: updated agent instructions (${countEntries(next)} Q&A entries, poll every ${ms}ms)`,
        );
      } catch (err) {
        console.warn('[knowledge] live refresh failed (keeping previous instructions)', err);
      }
    })();
  }, ms);

  ctx.addShutdownCallback(async () => {
    clearInterval(timer);
  });

  console.log(
    `[knowledge] live refresh enabled: polling MongoDB every ${ms}ms (set KNOWLEDGE_REFRESH_INTERVAL_MS to change)`,
  );
}
