import { connectMongo } from './db/mongoose';
import { UnknownQuestion } from './models/UnknownQuestion';

type SaveUnknownQuestionResult = {
  id: string;
};

export async function saveUnknownQuestion(question: string): Promise<SaveUnknownQuestionResult> {
  const normalizedQuestion = question.trim();

  if (normalizedQuestion.length === 0) {
    throw new Error('Question must not be empty.');
  }

  await connectMongo();

  const doc = await UnknownQuestion.create({
    question: normalizedQuestion,
    status: 'pending',
  });

  if (!doc?._id) {
    throw new Error('MongoDB insert did not return a document id.');
  }

  return { id: String(doc._id) };
}
