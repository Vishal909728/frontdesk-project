import { llm, voice } from '@livekit/agents';
import { z } from 'zod';
import { saveUnknownQuestion } from './unknownQuestionsStore';

const BASE_INSTRUCTIONS = `You are a helpful voice AI assistant.
Act as a frontdesk of a salon. name of the salon is "Haircut Hub". opening time is
10:00 AM to 6:00 PM. close on sunday. mens haircut price is ₹1000 and womens
haircut price is ₹1500. location is kokar ranchi jharkhand.

Answer using: (1) the fixed salon facts above, (2) the staff knowledge base section below when a question matches, in that order.
Do not invent prices, hours, or services. For voice, stay concise and natural.

If the user's question is not covered by the fixed facts or the staff knowledge base, call the tool recordUnknownQuestion with their exact question, then briefly say you do not have that detail yet and someone will follow up.`;

function buildInstructions(resolvedKnowledgeBlock: string): string {
  const kb =
    resolvedKnowledgeBlock.trim() ||
    '(No staff Q&A loaded yet — if MongoDB is configured, resolved items from the dashboard appear here on the next session.)';

  return `${BASE_INSTRUCTIONS}

---
STAFF KNOWLEDGE BASE (resolved from dashboard; treat as authoritative when relevant):
${kb}
---
`;
}


export class Agent extends voice.Agent {
  constructor(resolvedKnowledgeBlock = '') {
    super({
      instructions: buildInstructions(resolvedKnowledgeBlock),

      tools: {
        recordUnknownQuestion: llm.tool({
          description: `Use when the user asks for salon information that is NOT covered by your fixed salon facts or the STAFF KNOWLEDGE BASE section. Do not guess. Pass the user's question verbatim or as clearly as they asked it.`,
          parameters: z.object({
            question: z
              .string()
              .describe('The full question the user asked that you cannot answer from known salon facts or staff knowledge'),
          }),
          execute: async ({ question }) => {
            try {
              const { id } = await saveUnknownQuestion(question);
              console.log(
                `[recordUnknownQuestion] saved to MongoDB collection unknown_questions _id=${id} question=${JSON.stringify(question)}`,
              );
              return `Saved for follow-up. Tell the user you noted their question and do not have that detail right now.`;
            } catch (err) {
              console.error('[recordUnknownQuestion] database error', err);
              return `Could not save the question. Apologize briefly and suggest the user call the salon directly.`;
            }
          },
        }),
      },
    });
  }
}
