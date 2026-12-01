export const SITE_NAME = "TataGamer";
export const SITE_TAGLINE = "Free online games on tata games-play now!";
export const OG_IMAGE = "/og-default.jpg";

export const SITE_DISAMBIGUATION =
  "TataGamer (tatagamer.com) is strictly a free, family-safe HTML5 and WebGL browser game portal — no downloads, no accounts, and no real-money betting, lottery, or gambling.";

/**
 * Absolute site origin, used for canonical URLs, sitemap and structured data.
 * Defaults to https://tatagamer.com for production indexing and SEO.
 */
export function siteUrl(): string {
  let raw = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://tatagamer.com").trim();
  if (!raw || (raw.includes("localhost") && process.env.NODE_ENV === "production")) {
    raw = "https://tatagamer.com";
  }
  if (!raw) {
    raw = "https://tatagamer.com";
  }
  if (!/^https?:\/\//i.test(raw)) {
    raw = `https://${raw}`;
  }
  try {
    const url = new URL(raw);
    return url.origin;
  } catch {
    return "https://tatagamer.com";
  }
}

export function isAllowCrawl(): boolean {
  const raw = (process.env.NEXT_PUBLIC_ALLOW_CRAWL ?? "true").toString().trim().toLowerCase();
  if (["false", "0", "no", "off"].includes(raw)) {
    return false;
  }
  return true;
}

export const CAT_ICON: Record<string, string> = {
  ".IO": "globe",
  "2 Player": "users3",
  "3D": "cube",
  Action: "bolt",
  Adventure: "compass",
  Arcade: "joystick",
  Bejeweled: "diamond",
  Boys: "person",
  Clicker: "pointer",
  Cooking: "pot",
  Fighting: "fist",
  Girls: "dress",
  Hypercasual: "sparkle",
  Multiplayer: "users4",
  Puzzles: "puzzle",
  Racing: "car",
  Shooting: "target",
  Soccer: "ball",
  Sports: "trophy",
  Stickman: "run",
  Other: "dice",
};

/**
 * Truncates text at a clean word boundary without cutting mid-word.
 */
export function truncateAtWord(text: string, maxLen: number, suffix = ""): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (maxLen <= 0) return "";
  if (clean.length <= maxLen) return clean;

  const limit = Math.max(1, maxLen - suffix.length);
  const slice = clean.slice(0, limit);
  const lastSpace = slice.lastIndexOf(" ");
  const boundary = lastSpace > 0 ? slice.slice(0, lastSpace) : slice;
  const trimmed = boundary.replace(/[,;:\-–—(/]+$/g, "").trim();
  return `${trimmed}${suffix}`;
}

/**
 * Builds a game page `<title>` value that, combined with the layout template
 * (`%s | TataGamer`, +12 chars), stays <= 60 characters total.
 */
export function buildGameTitle(gameTitle: string): string {
  const cleanTitle = gameTitle.replace(/\s+/g, " ").trim() || "Free Game";
  const maxInner = 48; // 60 - " | TataGamer".length (12)

  const candidates = [
    `${cleanTitle} - Play Free Online`,
    `${cleanTitle} - Play Free`,
    `${cleanTitle} - Play`,
  ];

  for (const candidate of candidates) {
    if (candidate.length <= maxInner) {
      return candidate;
    }
  }

  const shortSuffix = " - Play";
  const trimmedName = truncateAtWord(cleanTitle, maxInner - shortSuffix.length);
  return `${trimmedName}${shortSuffix}`;
}

export function formatGenreLabel(category: string): string {
  const raw = category.trim();
  const lower = raw.toLowerCase();
  if (lower === "puzzles") return "puzzle";
  if (lower === "3d") return "3D";
  if (lower === ".io") return ".io";
  return lower || "arcade";
}

function ensureSentenceEnding(text: string): string {
  const trimmed = text.replace(/[,;:\-–—\s]+$/g, "").trim();
  if (!trimmed) return "";
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

/**
 * Builds a 145–160 character game meta description without mid-word cuts.
 */
export function buildGameDescription(game: {
  title: string;
  description: string;
  category: string;
}): string {
  const genre = formatGenreLabel(game.category);
  const suffix = `Play this free ${genre} browser game online on ${SITE_NAME} — no download needed.`;

  const maxSummaryLen = 160 - suffix.length - 1;
  const minSummaryLen = 145 - suffix.length - 1;

  let base = game.description.replace(/\s+/g, " ").trim();
  const fallbackExtra = `${game.title} delivers fast ${genre} gameplay right in your desktop or mobile browser with instant loading.`;

  if (!base || base.length < minSummaryLen) {
    base = base ? `${ensureSentenceEnding(base)} ${fallbackExtra}` : fallbackExtra;
  }

  let summary = ensureSentenceEnding(truncateAtWord(base, maxSummaryLen));

  // Guarantee minimum 145-char length even if a long word caused an early boundary cut.
  if (summary.length < minSummaryLen) {
    const padded = `${summary} Enjoy instant play on desktop and mobile.`;
    summary = ensureSentenceEnding(truncateAtWord(padded, maxSummaryLen));
  }

  if (summary.length > maxSummaryLen) {
    summary = ensureSentenceEnding(truncateAtWord(summary, maxSummaryLen - 1));
  }

  const combined = `${summary} ${suffix}`.replace(/\s+/g, " ").trim();
  if (combined.length <= 160) return combined;

  const tightSummary = ensureSentenceEnding(truncateAtWord(summary, 160 - suffix.length - 2));
  return `${tightSummary} ${suffix}`;
}

export function buildCategoryTitle(category: string, page = 1): string {
  return page > 1
    ? `Free ${category} Games - Play Online (Page ${page})`
    : `Free ${category} Games - Play Online`;
}

export interface GameAttributes {
  genreLabel: string;
  playMode: "SinglePlayer" | "MultiPlayer";
  playModeLabel: string;
  supportsKeyboard: boolean;
  supportsTouch: boolean;
  supportsMouse: boolean;
  controlsSummary: string;
  devicesSummary: string;
  technology: string;
}

export function analyzeGameAttributes(game: {
  title: string;
  category: string;
  tags: string;
  instructions: string;
  description: string;
}): GameAttributes {
  const genreLabel = formatGenreLabel(game.category);
  const catLower = game.category.trim().toLowerCase();
  const haystack = `${game.title} ${game.category} ${game.tags} ${game.instructions} ${game.description}`.toLowerCase();
  const instLower = game.instructions.toLowerCase();

  const isMulti =
    catLower === "2 player" ||
    catLower === "multiplayer" ||
    catLower === ".io" ||
    /\b(2 player|two player|multiplayer|co-op|pvp|versus|online battle|leaderboard)\b/.test(haystack);

  const mentionsKeyboard =
    /\b(wasd|arrow keys?|spacebar|space bar|keyboard|key|shift|ctrl|enter|esc|player 1|player 2)\b/.test(
      instLower
    ) || catLower === "2 player";

  const mentionsTouch =
    /\b(tap|swipe|touch|mobile|finger|on-screen|screen)\b/.test(instLower) ||
    /\b(mobile|touch|html5)\b/.test(game.tags.toLowerCase());

  const mentionsMouse =
    /\b(mouse|click|drag|aim|cursor|left button|right click)\b/.test(instLower);

  const touchFriendlyGenre = [
    "hypercasual",
    "puzzles",
    "bejeweled",
    "clicker",
    "cooking",
    "girls",
    "arcade",
    "boys",
    "sports",
    "soccer",
  ].includes(catLower);

  const keyboardOnlyHint =
    catLower === "2 player" && !mentionsTouch && mentionsKeyboard;

  const supportsTouch = keyboardOnlyHint ? false : mentionsTouch || touchFriendlyGenre || !mentionsKeyboard;
  const supportsKeyboard = mentionsKeyboard || ["action", "racing", "adventure", "shooting", "fighting", "3d", "stickman"].includes(catLower);
  const supportsMouse = mentionsMouse || !keyboardOnlyHint;

  const inputs: string[] = [];
  if (supportsTouch) inputs.push("Touch");
  if (supportsMouse) inputs.push("Mouse");
  if (supportsKeyboard) inputs.push("Keyboard (WASD / Arrows)");
  const controlsSummary = inputs.length > 0 ? inputs.join(", ") : "Mouse & Keyboard";

  const devicesSummary = supportsTouch
    ? "Desktop, Chromebook, iOS & Android"
    : "Desktop & Chromebook (Keyboard recommended)";

  return {
    genreLabel,
    playMode: isMulti ? "MultiPlayer" : "SinglePlayer",
    playModeLabel: isMulti
      ? catLower === "2 player"
        ? "2-Player & Single Player"
        : "Multiplayer"
      : "Single Player",
    supportsKeyboard,
    supportsTouch,
    supportsMouse,
    controlsSummary,
    devicesSummary,
    technology: "HTML5 / WebGL (Sandboxed Browser)",
  };
}

export const HOMEPAGE_FAQS: { q: string; a: string }[] = [
  {
    q: "Do I need to sign up?",
    a: `No. There are no accounts on ${SITE_NAME}. Open a game and play.`,
  },
  {
    q: "Does it cost anything?",
    a: "No. Every game listed here is free to play with no real-money betting, gambling, or paid subscriptions.",
  },
  {
    q: "Will it work on my phone?",
    a: "Most games support touch controls on iOS and Android browsers. Keyboard-first titles work best on a laptop, Chromebook, or desktop computer.",
  },
  {
    q: "A game won't load. What now?",
    a: "Refresh the page first. If it still won't start, check whether an ad blocker or a strict privacy extension is blocking the game frame.",
  },
  {
    q: "Can't find a game?",
    a: "Try searching a single word from the title, or browse the category boxes above. The catalogue is large and titles vary.",
  },
  {
    q: "How often are new games added?",
    a: "The catalogue refreshes automatically every hour, so new titles turn up on their own.",
  },
  {
    q: "Can I play the same game again later?",
    a: "Yes. Every game has its own page, so bookmarking it takes you straight back.",
  },
];

const CATEGORY_EDITORIAL_MAP: Record<string, string> = {
  ".io":
    "Dive into real-time multiplayer arenas with free .io browser games on TataGamer. Built with lightweight HTML5 and WebGL networking, these instant-play games match you against live opponents in seconds with zero downloads or account registration. Grow stronger, capture territory, dodge rivals, and climb live leaderboards directly from a desktop, Chromebook, or mobile browser.",
  "2 player":
    "Challenge a friend on the same screen with free 2 player keyboard games online. From split-keyboard racing duels and co-op puzzle platforms to head-to-head sports and arena battles, every title launches instantly in your browser without a second device or console. Pick a match, share the keyboard on your laptop or Chromebook, and jump straight into local multiplayer fun.",
  "3d":
    "Explore full 3D worlds right inside your web browser with WebGL-powered 3D games on TataGamer. Experience smooth 60 FPS driving simulators, third-person obstacle courses, flight challenges, and immersive action arenas without installing heavy desktop clients. Every 3D browser game runs inside a secure, sandboxed frame across Windows, macOS, Chromebooks, and modern smartphones.",
  action:
    "Jump into fast-paced combat, platforming, and survival challenges with free HTML5 action games on TataGamer. Test your timing across boss fights, parkour courses, ninja runs, and side-scrolling brawlers with zero waiting and no app downloads. Whether you prefer quick keyboard combos on desktop or responsive tap controls on mobile, our action collection updates hourly with top-played titles.",
  adventure:
    "Embark on story-driven quests, treasure hunts, and exploration challenges in our free online adventure games catalog. Solve environmental mysteries, unlock upgrades, and navigate uncharted levels directly in your web browser with automatic local save progress. No installers or sign-ups are needed to start your journey on laptop, tablet, or phone.",
  arcade:
    "Relive classic high-score chasing with free arcade browser games engineered for instant sessions. Enjoy brick breakers, retro space shooters, endless runners, and reflex challenges that load in seconds and reward sharp timing. Every arcade title runs cleanly in modern desktop and mobile browsers without plugins or downloads.",
  bejeweled:
    "Relax and sharpen your pattern recognition with free match-3 and Bejeweled-style browser games. Swap sparkling gems, trigger chain-reaction combos, and clear timed or endless boards with intuitive mouse clicks or mobile touch swipes. All puzzle-matching games run free online with zero downloads or registration.",
  boys:
    "Discover high-energy racing circuits, superhero battles, sports tournaments, and stunt challenges curated in our boys games collection. Every HTML5 title launches straight in your browser on Chromebook, PC, or mobile so you can switch seamlessly between genres with no installs and family-safe curation.",
  clicker:
    "Build empires one tap at a time with addictive free clicker and idle browser games on TataGamer. Upgrade production lines, unlock multipliers, and watch your numbers climb even during short study or work breaks. Progress saves automatically in your browser storage on both desktop and mobile devices.",
  cooking:
    "Step into virtual kitchens and test your time-management skills with free online cooking and restaurant games. Prepare custom orders, decorate cakes, flip burgers, and serve hungry guests before the timer runs out. Easy mouse and touch controls make every cooking game fun on tablets, phones, and laptops.",
  fighting:
    "Master combos, parries, and special moves in free browser fighting games you can play without downloads. Face AI challengers or local two-player rivals in martial arts tournaments, stickman duels, and arena brawls with responsive keyboard controls and instant rematches.",
  girls:
    "Explore creative dress-up studios, fashion makeovers, salon challenges, and cozy simulation titles in our free girls games hub. Mix outfits, design interiors, care for virtual pets, and play story adventures safely in your browser with intuitive touch and mouse controls.",
  hypercasual:
    "Pick up and play in five seconds with free hypercasual browser games built for effortless fun. Featuring clean one-tap and swipe mechanics, bright visuals, and quick rounds, hypercasual titles work brilliantly on smartphones, tablets, and Chromebooks whenever you want an instant break.",
  multiplayer:
    "Connect and compete worldwide with free online multiplayer browser games on TataGamer. Join team skirmishes, co-op survival rounds, and competitive arenas directly in your web browser without creating accounts or downloading large game clients.",
  puzzles:
    "Challenge your logic, spatial reasoning, and memory with instant play puzzle games on mobile, Chromebook, and desktop. From 2048 number merges and Sudoku grids to physics contraptions, word teasers, and escape rooms, every puzzle loads fast with zero downloads or paywalls.",
  racing:
    "Hit the gas in no-download HTML5 racing games and stunt driving simulators on TataGamer. Drift through street circuits, master off-road hill climbs, park precision rigs, and outrun rivals at 60 FPS directly in your browser on keyboard or mobile touch.",
  shooting:
    "Lock in your aim with free browser shooting games spanning tactical snipers, zombie defense, space dogfights, and arena target practice. Built with HTML5 and WebGL for crisp mouse and touch aiming, every shooter runs safely in a sandboxed browser window with no downloads.",
  soccer:
    "Score last-minute winners in free online soccer and football browser games. Play penalty shootouts, 1v1 arcade headers, free-kick challenges, and full tournament matches against AI or a friend on desktop, Chromebook, or mobile.",
  sports:
    "Compete across basketball, golf, tennis, boxing, cricket, and extreme sports in free HTML5 sports games on TataGamer. Quick match setup, intuitive controls, and zero-install browser play let you jump straight into the championship anytime.",
  stickman:
    "Enjoy physics-driven stunts, parkour escapes, sniper missions, and stick-figure brawls in our free stickman browser games collection. Lightweight graphics ensure smooth performance even on school Chromebooks and older mobile devices.",
};

export function getCategoryEditorial(category: string, count: number): {
  lead: string;
  body: string;
} {
  const key = category.trim().toLowerCase();
  const specific =
    CATEGORY_EDITORIAL_MAP[key] ??
    `Explore ${count.toLocaleString()} free ${category.toLowerCase()} browser games on ${SITE_NAME} with instant no-download play across desktop, Chromebook, iOS, and Android. Every HTML5 and WebGL title runs inside a secure browser sandbox with zero account requirements or hidden paywalls.`;

  return {
    lead: specific,
    body: `Our ${category} catalog currently features ${count.toLocaleString()} curated titles ordered by popularity and refreshed automatically every hour. Use the page controls above to browse every title, or switch genres anytime using the category bar — all games on ${SITE_NAME} are 100% free and family-safe.`,
  };
}
