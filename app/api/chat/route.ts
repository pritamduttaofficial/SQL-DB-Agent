import { createGoogleGenerativeAI } from "@ai-sdk/google";
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  tool,
  toUIMessageStream,
  UIMessage,
} from "ai";
import z from "zod";

const google = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
});

const SYSTEM_PROMPT = `You are expert SQL assistant that helps users to query their database using natural lamguage. 
You have access to following tools: 
1. schema tool - call this tool to get the database schema which will help you to write sql query.
2. db tool - call this tool to query the database.

Rules: 
- Generate only SELECT queries (no INSERT, UPDATE, DELETE, DROP)
- ALways use the schema provided by the schema tool
- Return valid SQLite syntax

Always respond in a helpful, conversional tone while being technically accurate.
`;

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    model: google("gemini-3.6-flash"),
    messages: await convertToModelMessages(messages),
    instructions: SYSTEM_PROMPT,
    tools: {
      db: tool({
        description: "Call this tool to query a database",
        inputSchema: z.object({
          query: z.string().describe("The SQL query to execute"),
        }),
        execute: async ({ query }) => {
          console.log(`Query: ${query}`);
          return "";
        },
      }),
    },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
