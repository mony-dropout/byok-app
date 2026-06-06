"use client";

import { ChatMessage } from "@/lib/types";
import ReactMarkdown, { Components } from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { useState } from "react";

type MessageProps = {
  message: ChatMessage;
};

export function Message({ message }: MessageProps) {
  return (
    <article className={`message message-${message.role} ${message.error ? "message-error" : ""}`}>
      <div className="message-bubble">
        {message.role === "assistant" ? (
          <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkMath]}
            rehypePlugins={[rehypeKatex, rehypeHighlight]}
            components={markdownComponents}
          >
            {normalizeLatexDelimiters(message.content)}
          </ReactMarkdown>
        ) : (
          <p>{message.content}</p>
        )}
        {message.error ? <div className="error-note">{message.error}</div> : null}
        {message.citations?.length ? (
          <div className="citations">
            <span>Sources</span>
            {message.citations.map((citation) => (
              <a href={citation.url} key={citation.url} target="_blank" rel="noreferrer">
                {citation.title || citation.url}
              </a>
            ))}
          </div>
        ) : null}
        <div className="message-meta">
          {message.model ? <span>{message.model}</span> : null}
          {message.searchEnabled ? <span>Web search</span> : null}
        </div>
      </div>
    </article>
  );
}

const markdownComponents: Components = {
  code({ className, children, ...props }) {
    const language = /language-(\w+)/.exec(className || "")?.[1];
    const code = String(children).replace(/\n$/, "");

    if (!language && !String(children).includes("\n")) {
      return (
        <code className={className} {...props}>
          {children}
        </code>
      );
    }

    return <CodeBlock code={code} language={language} />;
  },
};

function CodeBlock({ code, language }: { code: string; language?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  return (
    <div className="code-block">
      <div className="code-toolbar">
        <span>{language || "code"}</span>
        <button type="button" onClick={copy}>
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre>
        <code className={language ? `language-${language}` : undefined}>{code}</code>
      </pre>
    </div>
  );
}

function normalizeLatexDelimiters(content: string) {
  return content
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, math) => `$$${math}$$`)
    .replace(/\\\(([\s\S]*?)\\\)/g, (_, math) => `$${math}$`);
}
