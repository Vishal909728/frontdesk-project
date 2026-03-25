import mongoose from 'mongoose';

// Mongoose is CJS; avoid named ESM imports so Node can load it at runtime.
const { Schema, model, models } = mongoose;

export type QuestionStatus = 'pending' | 'resolved';

const unknownQuestionSchema = new Schema(
  {
    question: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['pending', 'resolved'],
      default: 'pending',
      required: true,
    },
    /** Filled when status is updated to `resolved` */
    answer: { type: String, default: null },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

/** Collection: `unknown_questions` — new rows use `status: "pending"` until you resolve them. */
export const UnknownQuestion =
  models.UnknownQuestion ?? model('UnknownQuestion', unknownQuestionSchema, 'unknown_questions');
