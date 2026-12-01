import React from "react";
import Image from "next/image";
import Link from "next/link";
import type { Game } from "@/lib/games";
import { parseMarkdownBlocks, type BlogPost, type MarkdownBlock } from "@/lib/blog";
import { GameCard } from "@/components/GameCard";

interface BlogArticleBodyProps {
  post: BlogPost;
  embeddedGames: Game[];
}

/**
 * Renders inline markdown (**bold**, *italic*, `code`, [label](href)) safely without raw HTML injection.
 */
function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={key++} className="font-bold text-[#06373b]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      parts.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={key++}
          className="rounded-md bg-teal-50 px-1.5 py-0.5 font-mono text-[0.9em] font-semibold text-teal-800 border border-teal-100"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("[")) {
      const lm = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (lm) {
        const [, label, href] = lm;
        const isInternal = href.startsWith("/");
        parts.push(
          isInternal ? (
            <Link key={key++} href={href} className="font-bold text-[#009cff] hover:underline">
              {label}
            </Link>
          ) : (
            <a
              key={key++}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#009cff] hover:underline"
            >
              {label}
            </a>
          )
        );
      }
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

/**
 * 950x500px Inner Content Banner — width matches the 950px article content column
 * so text blocks and banners stay cleanly synchronized and structured.
 */
function InnerBanner({
  src,
  alt,
  caption,
}: {
  src: string;
  alt: string;
  caption?: string;
}) {
  return (
    <figure className="my-8 w-full">
      <div className="relative w-full aspect-950/500 overflow-hidden rounded-[20px] sm:rounded-3xl bg-slate-900 border border-teal-100 shadow-[0_6px_16px_rgba(6,55,59,0.12)]">
        <Image
          src={src}
          alt={alt}
          width={950}
          height={500}
          sizes="(max-width: 1024px) 100vw, 950px"
          className="h-full w-full object-cover"
        />
      </div>
      {caption && (
        <figcaption className="mt-2.5 text-center text-xs sm:text-sm font-medium text-zinc-500">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

function EmbeddedGamesBlock({
  games,
  category,
}: {
  games: Game[];
  category?: string;
}) {
  if (!games.length) return null;

  return (
    <aside
      aria-label="Recommended playable games"
      className="my-8 w-full rounded-3xl border border-sky-100 bg-sky-50/70 p-5 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-block rounded-full bg-[#009cff]/10 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#009cff]">
            Play Instantly
          </span>
          <h3 className="mt-1 text-lg font-extrabold text-[#06373b]">
            {category ? `Top ${category} Games Featured in This Guide` : "Featured Browser Games"}
          </h3>
        </div>
        <Link
          href="/"
          className="text-xs font-extrabold text-[#009cff] hover:underline"
        >
          Browse all games &rarr;
        </Link>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
        {games.map((g) => (
          <GameCard
            key={g.id}
            id={g.id}
            title={g.title}
            slug={g.slug}
            thumbnail={g.thumb}
            category={g.category}
          />
        ))}
      </div>
    </aside>
  );
}

function injectDefaultMarkers(blocks: MarkdownBlock[]): MarkdownBlock[] {
  const hasB1 = blocks.some((b) => b.type === "marker" && b.name === "banner-1");
  const hasB2 = blocks.some((b) => b.type === "marker" && b.name === "banner-2");
  const hasGames = blocks.some((b) => b.type === "marker" && b.name === "games");

  if (hasB1 && hasB2 && hasGames) return blocks;

  const result = [...blocks];
  const contentCount = result.length;

  if (!hasB1) {
    const pos = Math.min(result.length, Math.max(1, Math.floor(contentCount * 0.3)));
    result.splice(pos, 0, { type: "marker", name: "banner-1" });
  }
  if (!hasGames) {
    const pos = Math.min(result.length, Math.max(2, Math.floor(result.length * 0.55)));
    result.splice(pos, 0, { type: "marker", name: "games" });
  }
  if (!hasB2) {
    const pos = Math.min(result.length, Math.max(3, Math.floor(result.length * 0.72)));
    result.splice(pos, 0, { type: "marker", name: "banner-2" });
  }

  return result;
}

export function BlogArticleBody({ post, embeddedGames }: BlogArticleBodyProps) {
  const rawBlocks = parseMarkdownBlocks(post.content);
  const blocks = injectDefaultMarkers(rawBlocks);

  return (
    <div className="space-y-5 text-base sm:text-[17px] leading-[1.8] text-zinc-700">
      {blocks.map((block, idx) => {
        if (block.type === "marker") {
          if (block.name === "banner-1") {
            return (
              <InnerBanner
                key={`b1-${idx}`}
                src={post.banner1}
                alt={post.banner1Alt}
                caption={post.banner1Caption}
              />
            );
          }
          if (block.name === "banner-2") {
            return (
              <InnerBanner
                key={`b2-${idx}`}
                src={post.banner2}
                alt={post.banner2Alt}
                caption={post.banner2Caption}
              />
            );
          }
          return (
            <EmbeddedGamesBlock
              key={`games-${idx}`}
              games={embeddedGames}
              category={post.gameCategory}
            />
          );
        }

        if (block.type === "heading") {
          if (block.level === 2) {
            return (
              <h2
                key={`h2-${idx}`}
                id={block.id}
                className="scroll-mt-8 pt-4 text-2xl sm:text-[28px] font-black tracking-tight text-[#06373b]"
              >
                {block.text}
              </h2>
            );
          }
          return (
            <h3
              key={`h3-${idx}`}
              id={block.id}
              className="scroll-mt-8 pt-2 text-lg sm:text-xl font-extrabold text-[#06373b]"
            >
              {block.text}
            </h3>
          );
        }

        if (block.type === "paragraph") {
          return <p key={`p-${idx}`}>{renderInline(block.text)}</p>;
        }

        if (block.type === "blockquote") {
          return (
            <blockquote
              key={`q-${idx}`}
              className="my-6 rounded-2xl border-l-4 border-[#009cff] bg-sky-50/60 px-5 py-4 text-sm sm:text-base font-medium text-[#06373b]"
            >
              {renderInline(block.text)}
            </blockquote>
          );
        }

        if (block.type === "list") {
          const Tag = block.ordered ? "ol" : "ul";
          return (
            <Tag
              key={`list-${idx}`}
              className={`space-y-2.5 pl-6 ${
                block.ordered ? "list-decimal" : "list-disc marker:text-teal-600"
              }`}
            >
              {block.items.map((item, j) => (
                <li key={j}>{renderInline(item)}</li>
              ))}
            </Tag>
          );
        }

        if (block.type === "table") {
          return (
            <div
              key={`tbl-${idx}`}
              className="my-6 overflow-x-auto rounded-2xl border border-teal-100 bg-white shadow-xs"
            >
              <table className="w-full border-collapse text-left text-sm sm:text-base">
                <thead>
                  <tr className="bg-teal-50/80 text-[#06373b]">
                    {block.headers.map((h, hi) => (
                      <th key={hi} className="px-4 py-3 font-extrabold border-b border-teal-100">
                        {renderInline(h)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {block.rows.map((row, ri) => (
                    <tr key={ri} className="hover:bg-teal-50/30 transition-colors">
                      {row.map((cell, ci) => (
                        <td key={ci} className="px-4 py-3 text-zinc-700">
                          {renderInline(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        return null;
      })}
    </div>
  );
}
