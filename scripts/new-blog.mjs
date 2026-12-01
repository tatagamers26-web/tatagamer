// Run: node scripts/new-blog.mjs "Your Blog Post Title" "Game Guides"
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const rawTitle = process.argv[2];
const rawCategory = process.argv[3] || "Game Guides";

if (!rawTitle) {
  console.error('Usage: node scripts/new-blog.mjs "Your Post Title" "Game Guides"');
  process.exit(1);
}

const slug = rawTitle
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-+|-+$/g, "");

const today = new Date().toISOString().slice(0, 10);
const imageDir = path.join("public", "images", "blog", slug);
const postPath = path.join("content", "blog", `${slug}.md`);

if (!existsSync(imageDir)) {
  mkdirSync(imageDir, { recursive: true });
}

if (existsSync(postPath)) {
  console.error(`Post already exists: ${postPath}`);
  process.exit(1);
}

const template = `---
title: "${rawTitle.replace(/"/g, '\\"')}"
slug: "${slug}"
description: "Write a concise 140-155 character SEO meta description summarizing this guide."
category: "${rawCategory}"
publishedAt: "${today}"
updatedAt: "${today}"
author: "TataGamer Editorial Team"
authorRole: "Browser Gaming Curators"
featured: false
mainBanner: "/images/blog/${slug}/main-banner.png"
mainBannerAlt: "${rawTitle.replace(/"/g, '\\"')} — Main Banner"
banner1: "/images/blog/${slug}/banner-1.png"
banner1Alt: "${rawTitle.replace(/"/g, '\\"')} — Gameplay Preview"
banner1Caption: "Caption for inner Content Banner 1 (950x500px)"
banner2: "/images/blog/${slug}/banner-2.png"
banner2Alt: "${rawTitle.replace(/"/g, '\\"')} — Strategy Tips"
banner2Caption: "Caption for inner Content Banner 2 (950x500px)"
gameCategory: "Arcade"
gameKeywords:
  - arcade
  - racing
  - puzzle
keyTakeaways:
  - First key takeaway for quick AI/reader answers.
  - Second practical tip or highlight.
  - Works instantly in any modern desktop or mobile browser with zero downloads.
tags:
  - Browser Games
  - Free Online Games
faqs:
  - q: "Is this game free to play on TataGamer?"
    a: "Yes. Every game featured in this guide runs free in your browser with no downloads or sign-ups."
  - q: "Does it work on mobile and Chromebook?"
    a: "Yes. Most HTML5 games run smoothly on phones, tablets, Chromebooks, and desktop browsers."
---

## Why This Matters for Browser Gamers

Introduce the topic with clear, direct answers and real player observations.

[[banner-1]]

## Top Tips & Core Mechanics

Explain controls, progression, and practical strategies you tested yourself.

[[games]]

## Advanced Tricks & Best Alternatives

Compare top games or share pro tips for beating tough levels.

[[banner-2]]

## Final Verdict

Wrap up with a clear recommendation and next games to try on TataGamer.
`;

mkdirSync(path.dirname(postPath), { recursive: true });
writeFileSync(postPath, template, "utf8");

console.log(`Created blog post: ${postPath}`);
console.log(`Upload your 3 images to ${imageDir}/:`);
console.log(`  1. main-banner.png  (1420x600px)`);
console.log(`  2. banner-1.png     (950x500px)`);
console.log(`  3. banner-2.png     (950x500px)`);
