import React from "react";

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter((p) => p !== "");
  return parts.map((part, i) => {
    const key = `${keyPrefix}-${i}`;
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={key} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={key} className="rounded-md border border-white/10 bg-white/[0.06] px-1.5 py-0.5 font-mono text-[0.85em] text-beam-soft">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

type Block =
  | { type: "h2"; text: string; number: number }
  | { type: "h3"; text: string }
  | { type: "p"; text: string }
  | { type: "quote"; text: string }
  | { type: "ul"; items: string[] };

function parseBlocks(content: string): Block[] {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];
  let headingCount = 0;

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ type: "p", text: paragraph.join(" ") });
      paragraph = [];
    }
  };
  const flushList = () => {
    if (list.length) {
      blocks.push({ type: "ul", items: list });
      list = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line === "") {
      flushParagraph();
      flushList();
      continue;
    }
    if (line.startsWith("### ")) {
      flushParagraph();
      flushList();
      blocks.push({ type: "h3", text: line.slice(4) });
    } else if (line.startsWith("## ")) {
      flushParagraph();
      flushList();
      headingCount += 1;
      blocks.push({ type: "h2", text: line.slice(3), number: headingCount });
    } else if (line.startsWith("> ")) {
      flushParagraph();
      flushList();
      blocks.push({ type: "quote", text: line.slice(2) });
    } else if (line.startsWith("- ") || line.startsWith("* ")) {
      flushParagraph();
      list.push(line.slice(2));
    } else {
      flushList();
      paragraph.push(line);
    }
  }
  flushParagraph();
  flushList();
  return blocks;
}

export function Story({ content }: { content: string }) {
  const blocks = parseBlocks(content);
  if (!blocks.length) return null;

  return (
    <div className="story space-y-10">
      {blocks.map((block, i) => {
        const key = `b-${i}`;
        switch (block.type) {
          case "h2":
            return (
              <div key={key} className="flex items-baseline gap-4 pt-2">
                <span className="font-mono text-[11px] tracking-[0.2em] text-beam">
                  {String(block.number).padStart(2, "0")}
                </span>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  {block.text}
                </h2>
              </div>
            );
          case "h3":
            return (
              <h3 key={key} className="font-display text-xl font-medium text-white">
                {block.text}
              </h3>
            );
          case "quote":
            return (
              <blockquote
                key={key}
                className="border-l-2 border-beam pl-5 font-display text-lg leading-relaxed text-white/90 sm:text-xl"
              >
                {renderInline(block.text, key)}
              </blockquote>
            );
          case "ul":
            return (
              <ul key={key} className="space-y-3">
                {block.items.map((item, j) => (
                  <li key={`${key}-${j}`} className="flex gap-3 text-[15px] leading-relaxed text-mute sm:text-base">
                    <span
                      aria-hidden="true"
                      className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-beam shadow-[0_0_10px_rgba(76,141,255,0.8)]"
                    />
                    <span>{renderInline(item, `${key}-${j}`)}</span>
                  </li>
                ))}
              </ul>
            );
          default:
            return (
              <p key={key} className="max-w-[65ch] text-[15px] leading-[1.8] text-mute sm:text-base">
                {renderInline(block.text, key)}
              </p>
            );
        }
      })}
    </div>
  );
}
