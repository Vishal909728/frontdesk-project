import mongoose from "mongoose";
import { connectMongo } from "./mongoose";

const { Schema, model, models } = mongoose;

export type QuestionStatus = "pending" | "resolved";

export type DashboardQuestion = {
  id: string;
  question: string;
  status: QuestionStatus;
  answer: string;
  resolvedAt: Date | null;
  createdAt: Date | null;
  updatedAt: Date | null;
};

type UnknownQuestionRecord = {
  _id: mongoose.Types.ObjectId;
  question: string;
  status: QuestionStatus;
  answer?: string | null;
  resolvedAt?: Date | null;
  createdAt?: Date | null;
  updatedAt?: Date | null;
};

const unknownQuestionSchema = new Schema(
  {
    question: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["pending", "resolved"],
      default: "pending",
      required: true,
    },
    answer: { type: String, default: null },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

const UnknownQuestionModel =
  (models.UnknownQuestion as mongoose.Model<UnknownQuestionRecord> | undefined) ??
  model<UnknownQuestionRecord>(
    "UnknownQuestion",
    unknownQuestionSchema,
    "unknown_questions",
  );

function toDashboardQuestion(doc: UnknownQuestionRecord): DashboardQuestion {
  return {
    id: String(doc._id),
    question: String(doc.question ?? "").trim(),
    status: doc.status,
    answer: String(doc.answer ?? "").trim(),
    resolvedAt: doc.resolvedAt ?? null,
    createdAt: doc.createdAt ?? null,
    updatedAt: doc.updatedAt ?? null,
  };
}

export async function listQuestions(): Promise<{
  resolved: DashboardQuestion[];
  unresolved: DashboardQuestion[];
}> {
  await connectMongo();

  const docs = (await UnknownQuestionModel.find({})
    .sort({ status: 1, resolvedAt: -1, createdAt: -1, updatedAt: -1 })
    .lean()
    .exec()) as UnknownQuestionRecord[];

  const questions = docs.map(toDashboardQuestion);

  const resolved = questions.filter(
    (question) =>
      question.status === "resolved" && question.answer.trim().length > 0,
  );
  const unresolved = questions.filter((question) => !resolved.includes(question));

  return { resolved, unresolved };
}

export async function resolveQuestion(id: string, answer: string): Promise<void> {
  await connectMongo();

  const normalizedId = id.trim();
  const normalizedAnswer = answer.trim();

  if (!normalizedId) {
    throw new Error("Question id is required.");
  }

  if (!normalizedAnswer) {
    throw new Error("Answer is required.");
  }

  const updated = await UnknownQuestionModel.findByIdAndUpdate(
    normalizedId,
    {
      $set: {
        answer: normalizedAnswer,
        status: "resolved",
        resolvedAt: new Date(),
      },
    },
    { new: true },
  ).exec();

  if (!updated) {
    throw new Error("Question not found.");
  }
}
