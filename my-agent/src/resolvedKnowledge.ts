/**
 * Knowledge base loader: reads from the **UnknownQuestion** Mongoose model
 * (MongoDB collection `unknown_questions`).
 *
 * Any row that has a non-empty staff **answer** is treated as verified knowledge —
 * same documents the dashboard creates as "unknown" and later fills with an answer.
 * We do not require `status === "resolved"` so the KB stays correct even if status
 * is out of sync, as long as `answer` is set.
 */
import mongoose from 'mongoose';
import { connectMongo } from './db/mongoose';
import { UnknownQuestion } from './models/UnknownQuestion';

type QuestionWithAnswerLean = { question: string; answer?: string | null };

/** `models.X ?? model()` is typed as a union; cast for query chaining. */
const UnknownQuestionModel = UnknownQuestion as mongoose.Model<QuestionWithAnswerLean>;

function maxEntries(): number {
  const n = Number.parseInt(process.env.KNOWLEDGE_MAX_RESOLVED ?? '50', 10);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 200) : 50;
}

/**
 * Returns a markdown-style block to append to the agent instructions, or empty string if none / on error.
 */
export async function fetchResolvedKnowledgeBlock(): Promise<string> {
  await connectMongo();
  const limit = maxEntries();

  // Must have a string answer with at least one non-whitespace character
  const raw = (await UnknownQuestionModel.find({
    answer: { $exists: true, $type: 'string', $regex: /\S/ },
  })
    .sort({ resolvedAt: -1, updatedAt: -1 })
    .limit(Math.min(limit * 3, 500))
    .select({ question: 1, answer: 1 })
    .lean()
    .exec()) as QuestionWithAnswerLean[];

  const docs = raw
    .map((d) => ({
      question: String(d.question ?? '').trim(),
      answer: String(d.answer ?? '').trim(),
    }))
    .filter((d) => d.question.length > 0 && d.answer.length > 0)
    .slice(0, limit);

  if (docs.length === 0) {
    return '';
  }

  const lines = docs.map((d, i) => {
    return `${i + 1}. Question: ${d.question}\n   Answer: ${d.answer}`;
  });

  return [
    'Additional verified knowledge from staff (UnknownQuestion / unknown_questions with answers; use for matching customer questions; answer concisely for voice):',
    '',
    ...lines,
  ].join('\n');
}
