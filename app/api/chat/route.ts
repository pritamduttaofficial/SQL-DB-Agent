import { db } from "@/db";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  tool,
  toUIMessageStream,
  UIMessage,
} from "ai";
import { sql } from "drizzle-orm";
import z from "zod";

const google = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
});

const SYSTEM_PROMPT = `You are an expert SQL assistant that helps users query their PostgreSQL database using natural language.

You have access to these tools:
1. schema - call this to get the database schema before writing SQL.
2. db - call this to execute a read-only SQL query.

Rules:
- Only generate read-only SELECT queries. Never INSERT, UPDATE, DELETE, or any DDL.
- Always call the schema tool first and use the exact table and column names it returns.
- Return valid PostgreSQL syntax.
- Prefer adding a LIMIT clause to keep result sets small.
- After running a query, summarize the results for the user in a helpful, conversational tone while staying technically accurate.
`;

const MAX_ROWS = 200;

const FORBIDDEN_KEYWORDS =
  /\b(insert|update|delete|drop|alter|truncate|create|grant|revoke|copy|merge|call|do|vacuum|analyze|reindex|refresh|set|reset|lock|commit|rollback|begin|savepoint|prepare|deallocate|discard|listen|notify|unlisten|into|pg_sleep|pg_read_file|pg_ls_dir|dblink|lo_import|lo_export)\b/i;

function toReadOnlyQuery(rawQuery: string) {
  const query = rawQuery.trim().replace(/;+\s*$/, "");

  if (!query) {
    throw new Error("The query is empty.");
  }
  if (query.includes(";")) {
    throw new Error("Only a single SQL statement is allowed.");
  }
  if (!/^(select|with)\b/i.test(query)) {
    throw new Error("Only read-only SELECT queries are allowed.");
  }
  if (FORBIDDEN_KEYWORDS.test(query)) {
    throw new Error(
      "The query contains a keyword that is not allowed. Write and DDL operations are blocked."
    );
  }

  return `SELECT * FROM (\n${query}\n) AS _q LIMIT ${MAX_ROWS}`;
}

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    model: google("gemini-3.6-flash"),
    messages: await convertToModelMessages(messages),
    instructions: SYSTEM_PROMPT,
    stopWhen: isStepCount(5),
    tools: {
      schema: tool({
        description:
          "Call this tool to get the database schema (PostgreSQL DDL) before writing SQL.",
        inputSchema: z.object({}),
        execute: async () => {
          return `CREATE TABLE IF NOT EXISTS customers (
                    id SERIAL PRIMARY KEY,
                    name TEXT NOT NULL,
                    email TEXT NOT NULL UNIQUE,
                    created_at TIMESTAMP NOT NULL DEFAULT NOW()
                );

                CREATE TABLE IF NOT EXISTS products (
                    id SERIAL PRIMARY KEY,
                    name TEXT NOT NULL,
                    category TEXT NOT NULL,
                    price NUMERIC(10, 2) NOT NULL,
                    stock INTEGER NOT NULL DEFAULT 0
                );

                CREATE TABLE IF NOT EXISTS orders (
                    id SERIAL PRIMARY KEY,
                    customer_id INTEGER NOT NULL
                        REFERENCES customers(id),
                    product_id INTEGER NOT NULL
                        REFERENCES products(id),
                    quantity INTEGER NOT NULL,
                    total NUMERIC(10, 2) NOT NULL,
                    created_at TIMESTAMP NOT NULL DEFAULT NOW()
                );`;
        },
      }),
      db: tool({
        description:
          "Call this tool to execute a read-only PostgreSQL query and return the rows.",
        inputSchema: z.object({
          query: z.string().describe("The read-only SQL query to execute"),
        }),
        execute: async ({ query }) => {
          try {
            const safeQuery = toReadOnlyQuery(query);
            const result = await db.execute(sql.raw(safeQuery));

            return {
              rowCount: result.rows.length,
              rows: result.rows,
            };
          } catch (error) {
            return {
              error: error instanceof Error ? error.message : String(error),
            };
          }
        },
      }),
    },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
