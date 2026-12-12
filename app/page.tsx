"use client";

import { useChat } from "@ai-sdk/react";
import { useEffect, useRef, useState } from "react";

type MessagePart = {
  type: string;
  text?: string;
  state?: string;
  input?: unknown;
  output?: unknown;
  errorText?: string;
  toolCallId?: string;
};

function formatValue(value: unknown) {
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function ToolPart({ name, part }: { name: string; part: MessagePart }) {
  const isDone = part.state === "output-available";
  const isError = part.state === "output-error";
  const label = isError ? "Failed" : isDone ? "Completed" : "Running";

  return (
    <details className="group rounded-lg border border-zinc-200 bg-zinc-50 text-sm dark:border-zinc-800 dark:bg-zinc-900/60">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2 select-none">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-zinc-200 text-[10px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
            {name === "db" ? "DB" : "S"}
          </span>
          <span className="font-medium text-zinc-800 dark:text-zinc-100">
            {name === "db" ? "Database query" : "Schema lookup"}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
              isError
                ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                : isDone
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
            }`}
          >
            {label}
          </span>
        </div>
        <span className="text-xs text-zinc-500 group-open:hidden">Show</span>
        <span className="hidden text-xs text-zinc-500 group-open:inline">
          Hide
        </span>
      </summary>
      <div className="space-y-3 border-t border-zinc-200 px-3 py-3 dark:border-zinc-800">
        {part.input !== undefined ? (
          <div>
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
              Input
            </p>
            <pre className="overflow-x-auto whitespace-pre-wrap rounded-md bg-white p-2 text-xs text-zinc-700 dark:bg-zinc-950 dark:text-zinc-300">
              {formatValue(part.input)}
            </pre>
          </div>
        ) : null}
        {part.output !== undefined ? (
          <div>
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
              Result
            </p>
            <pre className="overflow-x-auto whitespace-pre-wrap rounded-md bg-white p-2 text-xs text-zinc-700 dark:bg-zinc-950 dark:text-zinc-300">
              {formatValue(part.output)}
            </pre>
          </div>
        ) : null}
        {part.errorText ? (
          <div>
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-red-500">
              Error
            </p>
            <pre className="overflow-x-auto whitespace-pre-wrap rounded-md bg-red-50 p-2 text-xs text-red-700 dark:bg-red-950/30 dark:text-red-300">
              {part.errorText}
            </pre>
          </div>
        ) : null}
      </div>
    </details>
  );
}

function Avatar({ role }: { role: "user" | "assistant" }) {
  const isUser = role === "user";
  return (
    <div
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
        isUser
          ? "bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900"
          : "bg-blue-600 text-white"
      }`}
    >
      {isUser ? "You" : "AI"}
    </div>
  );
}

export default function Chat() {
  const [input, setInput] = useState("");
  const { messages, sendMessage, error, status } = useChat();
  const endRef = useRef<HTMLDivElement | null>(null);

  const isBusy = status === "submitted" || status === "streaming";

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, status]);

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-sm font-bold text-white">
              DB
            </div>
            <div>
              <h1 className="text-base font-semibold leading-tight">
                Database AI Agent
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Ask questions about your data in plain English
              </p>
            </div>
          </div>
          <div className="hidden items-center gap-2 text-xs text-zinc-500 sm:flex">
            <span
              className={`h-2 w-2 rounded-full ${isBusy ? "bg-amber-400" : "bg-emerald-500"}`}
            />
            {isBusy ? "Thinking..." : "Ready"}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 sm:px-6">
        <div className="flex-1 space-y-6 py-6">
          {messages.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-lg font-bold text-white">
                DB
              </div>
              <h2 className="text-xl font-semibold">
                What would you like to know?
              </h2>
              <p className="mt-2 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
                I can explore your database schema and run read-only SQL queries
                to answer questions about your customers, products, and orders.
              </p>
              <div className="mt-6 grid w-full max-w-lg gap-2 sm:grid-cols-2">
                {[
                  "Show me all customers",
                  "Which products are low on stock?",
                  "What are the top selling products?",
                  "How many orders were placed?",
                ].map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => {
                      setInput(suggestion);
                    }}
                    className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-left text-sm text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {messages.map((message) => {
            const isUser = message.role === "user";
            const textParts = message.parts.filter(
              (part) => part.type === "text",
            );
            const toolParts = message.parts.filter(
              (part) => part.type === "tool-schema" || part.type === "tool-db",
            );
            const hasText = textParts.some(
              (part) => part.type === "text" && part.text.trim().length > 0,
            );

            return (
              <div
                key={message.id}
                className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
              >
                {!isUser ? <Avatar role="assistant" /> : null}

                <div
                  className={`flex max-w-[85%] flex-col gap-3 ${isUser ? "items-end" : "items-start"}`}
                >
                  <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">
                      {isUser ? "You" : "Assistant"}
                    </span>
                  </div>

                  {toolParts.length > 0 ? (
                    <div className="flex w-full flex-col gap-2">
                      {toolParts.map((part, index) => {
                        const name = part.type === "tool-db" ? "db" : "schema";
                        return (
                          <ToolPart
                            key={`${message.id}-tool-${index}`}
                            name={name}
                            part={part as MessagePart}
                          />
                        );
                      })}
                    </div>
                  ) : null}

                  {hasText ? (
                    <div
                      className={`rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                        isUser
                          ? "bg-blue-600 text-white"
                          : "border border-zinc-200 bg-white text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                      }`}
                    >
                      {textParts.map((part, index) =>
                        part.type === "text" ? (
                          <div
                            key={`${message.id}-text-${index}`}
                            className="whitespace-pre-wrap"
                          >
                            {part.text}
                          </div>
                        ) : null,
                      )}
                    </div>
                  ) : null}
                </div>

                {isUser ? <Avatar role="user" /> : null}
              </div>
            );
          })}

          {isBusy ? (
            <div className="flex gap-3">
              <Avatar role="assistant" />
              <div className="rounded-2xl border border-zinc-200 bg-white px-4 py-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.2s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.1s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-400" />
                </div>
              </div>
            </div>
          ) : null}

          {error ? (
            <div className="mx-auto max-w-2xl rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
              <span className="font-medium">Something went wrong.</span>{" "}
              {error.message}
            </div>
          ) : null}

          <div ref={endRef} />
        </div>
      </main>

      <div className="sticky bottom-0 border-t border-zinc-200 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
        <form
          className="mx-auto flex w-full max-w-4xl items-end gap-3 px-4 py-4 sm:px-6"
          onSubmit={(e) => {
            e.preventDefault();
            const value = input.trim();
            if (!value || isBusy) return;
            sendMessage({ text: value });
            setInput("");
          }}
        >
          <div className="relative flex-1">
            <textarea
              className="max-h-40 min-h-12 w-full resize-none rounded-xl border border-zinc-300 bg-white px-4 py-3 pr-12 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-blue-500"
              value={input}
              placeholder="Ask about your database..."
              rows={1}
              onChange={(e) => setInput(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  const value = input.trim();
                  if (!value || isBusy) return;
                  sendMessage({ text: value });
                  setInput("");
                }
              }}
            />
          </div>
          <button
            type="submit"
            disabled={isBusy || !input.trim()}
            className="inline-flex h-12 shrink-0 items-center justify-center rounded-xl bg-blue-600 px-5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-500 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500"
          >
            Send
          </button>
        </form>
        <p className="pb-3 text-center text-[11px] text-zinc-400 dark:text-zinc-500">
          Responses are generated from read-only database queries.
        </p>
      </div>
    </div>
  );
}
