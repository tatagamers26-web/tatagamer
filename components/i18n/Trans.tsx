"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useI18n } from "./LanguageProvider";
import type { UIStrings } from "@/lib/i18n/dictionaries";

/** Render a localized UI dictionary key inside Server or Client components. */
export function T({ k }: { k: keyof UIStrings }) {
  const { t } = useI18n();
  return <>{t[k]}</>;
}

/** Render a localized category name. */
export function TCat({ name }: { name: string }) {
  const { tc } = useI18n();
  return <>{tc(name)}</>;
}

/**
 * React-safe translator for dynamic strings (e.g. GameMonetize descriptions,
 * instructions, FAQs, editorial summaries). Renders English SSR HTML first,
 * then batches translation via /api/translate when locale !== "en".
 */
export function TransText({ text }: { text: string }) {
  const { locale, translateTexts, getCachedTranslation } = useI18n();
  const trimmed = text.trim();
  const cached = locale === "en" ? text : getCachedTranslation(trimmed);
  const currentKey = `${locale}:${trimmed}`;
  const [asyncResult, setAsyncResult] = useState<{ key: string; value: string } | null>(null);

  useEffect(() => {
    if (!trimmed || locale === "en" || cached) return;

    let cancelled = false;
    void translateTexts([trimmed]).then((map) => {
      if (!cancelled && map[trimmed]) {
        setAsyncResult({ key: currentKey, value: map[trimmed] });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [trimmed, locale, cached, currentKey, translateTexts]);

  const display =
    locale === "en"
      ? text
      : cached ?? (asyncResult?.key === currentKey ? asyncResult.value : text);

  return <>{display}</>;
}

const SKIP_TAGS = new Set(["CODE", "PRE", "SCRIPT", "STYLE", "SVG", "NOSCRIPT", "TEXTAREA", "INPUT"]);

function shouldSkipTextNode(node: Text): boolean {
  const raw = node.nodeValue;
  if (!raw || !raw.trim()) return true;
  if (raw.trim().length < 2) return true;
  // Skip pure numbers / symbols / punctuation
  if (!/[A-Za-z]/.test(raw)) return true;

  let el = node.parentElement;
  while (el) {
    if (SKIP_TAGS.has(el.tagName)) return true;
    if (el.getAttribute("translate") === "no" || el.hasAttribute("data-no-translate")) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

/**
 * Safely translates static server-rendered prose containers (About, Terms,
 * Developers, Privacy article, Blog body, Homepage editorial) using a WeakMap
 * of original English text nodes so switching languages or returning to English
 * restores exact text cleanly. Do NOT wrap interactive React state inside this.
 */
export function TranslateStaticRegion({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const originalsRef = useRef<WeakMap<Text, string>>(new WeakMap());
  const { locale, translateTexts } = useI18n();

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    let current = walker.nextNode();
    while (current) {
      const textNode = current as Text;
      if (!shouldSkipTextNode(textNode)) {
        if (!originalsRef.current.has(textNode)) {
          originalsRef.current.set(textNode, textNode.nodeValue ?? "");
        }
        nodes.push(textNode);
      }
      current = walker.nextNode();
    }

    if (locale === "en") {
      for (const n of nodes) {
        const orig = originalsRef.current.get(n);
        if (orig !== undefined && n.nodeValue !== orig) {
          n.nodeValue = orig;
        }
      }
      return;
    }

    const originals = nodes.map((n) => originalsRef.current.get(n) ?? n.nodeValue ?? "");
    const uniqueTrimmed = Array.from(
      new Set(originals.map((s) => s.trim()).filter((s) => s.length >= 2))
    );

    if (uniqueTrimmed.length === 0) return;

    let cancelled = false;
    void translateTexts(uniqueTrimmed).then((map) => {
      if (cancelled) return;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const orig = originals[i];
        const trimmed = orig.trim();
        const tr = map[trimmed];
        if (!tr || tr === trimmed) continue;
        const lead = orig.match(/^\s*/)?.[0] ?? "";
        const trail = orig.match(/\s*$/)?.[0] ?? "";
        n.nodeValue = `${lead}${tr}${trail}`;
      }
    });

    return () => {
      cancelled = true;
    };
  }, [locale, translateTexts]);

  return (
    <div ref={containerRef} className={className}>
      {children}
    </div>
  );
}
