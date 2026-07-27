import { skillKind, timezoneOffset, type Profile } from "./profile";
import {
  AVAILABILITY,
  COMMUNICATION_STYLES,
  RISK_TOLERANCES,
  STARTUP_STAGES,
  TECHNICAL_LEVELS,
} from "./profile";

/**
 * Deterministic co-founder compatibility engine.
 *
 * Scores a pair of profiles across nine weighted dimensions and explains every
 * one of them in plain English. It is a pure function of the two profiles: the
 * same inputs always produce the same score, which means results are cacheable,
 * testable, auditable, and cost nothing to compute.
 *
 * Missing data never fabricates confidence — an unanswered field scores a
 * neutral 50 and says so, which nudges people to complete their profile rather
 * than silently skewing their matches.
 */

export type DimensionKey =
  | "skills"
  | "roles"
  | "industry"
  | "stage"
  | "commitment"
  | "timezone"
  | "risk"
  | "communication"
  | "vision";

export type Dimension = {
  key: DimensionKey;
  label: string;
  /** 0-100 */
  score: number;
  /** Contribution to the overall score; all weights sum to 1. */
  weight: number;
  note: string;
};

export type Compatibility = {
  /** 0-100 weighted overall score. */
  score: number;
  dimensions: Dimension[];
  sharedSkills: string[];
  complementarySkills: string[];
  strengths: string[];
  watchouts: string[];
  conversationStarters: string[];
};

const WEIGHTS: Record<DimensionKey, number> = {
  skills: 0.18,
  roles: 0.14,
  industry: 0.12,
  commitment: 0.12,
  stage: 0.1,
  timezone: 0.1,
  risk: 0.08,
  communication: 0.08,
  vision: 0.08,
};

const NEUTRAL = 50;

function clamp(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function indexIn(list: readonly string[], value: string | null | undefined): number | null {
  if (!value) return null;
  const index = list.indexOf(value);
  return index === -1 ? null : index;
}

/** Score by how many positions apart two ordered choices are. */
function byDistance(distance: number, scale: number[]): number {
  return scale[Math.min(distance, scale.length - 1)];
}

/* ------------------------------- dimensions ------------------------------ */

function scoreSkills(a: Profile, b: Profile) {
  const setA = new Set((a.skills ?? []).filter(Boolean));
  const setB = new Set((b.skills ?? []).filter(Boolean));

  if (setA.size === 0 || setB.size === 0) {
    return {
      score: NEUTRAL,
      note: "One of you hasn't listed skills yet.",
      shared: [] as string[],
      complementary: [] as string[],
    };
  }

  const shared = [...setA].filter((skill) => setB.has(skill));
  const complementary = [...setB].filter((skill) => !setA.has(skill));
  const union = new Set([...setA, ...setB]);
  const jaccard = shared.length / union.size;

  // A great founding pair overlaps a little (shared language) but mostly
  // covers different ground. Peak at ~25% overlap.
  const complementarity = 100 * (1 - Math.min(1, Math.abs(jaccard - 0.25) / 0.6));

  // Do the two of you together cover building, selling, and shaping a product?
  const kinds = new Set([...union].map(skillKind));
  const coverage = (kinds.size / 3) * 100;

  const score = clamp(complementarity * 0.7 + coverage * 0.3);

  const note =
    shared.length === 0
      ? "Completely different skill sets — broad coverage, but find shared ground early."
      : jaccard > 0.6
        ? "Heavily overlapping skills; you may end up competing for the same work."
        : `${complementary.length} skills they bring that you don't, with ${shared.length} in common.`;

  return { score, note, shared, complementary };
}

function scoreRoles(a: Profile, b: Profile): { score: number; note: string } {
  const levelA = indexIn(TECHNICAL_LEVELS, a.technical_level);
  const levelB = indexIn(TECHNICAL_LEVELS, b.technical_level);
  if (levelA === null || levelB === null) {
    return { score: NEUTRAL, note: "Technical background not specified by both of you." };
  }
  const distance = Math.abs(levelA - levelB);
  const score = clamp(45 + (distance / (TECHNICAL_LEVELS.length - 1)) * 55);
  const note =
    distance >= 2
      ? "Clear technical/business split — the classic founding pair."
      : distance === 1
        ? "Slightly different technical depth; roles should still divide cleanly."
        : "Very similar technical depth — decide early who owns product vs. go-to-market.";
  return { score, note };
}

function scoreIndustry(a: Profile, b: Profile): { score: number; note: string } {
  if (!a.industry || !b.industry) {
    return { score: NEUTRAL, note: "Industry not specified by both of you." };
  }
  if (a.industry === b.industry) {
    return { score: 100, note: `You're both focused on ${a.industry}.` };
  }
  return {
    score: 40,
    note: `Different focus areas — ${a.industry} and ${b.industry}. Can work if the idea sits between them.`,
  };
}

function scoreStage(a: Profile, b: Profile): { score: number; note: string } {
  const stageA = indexIn(STARTUP_STAGES, a.startup_stage);
  const stageB = indexIn(STARTUP_STAGES, b.startup_stage);
  if (stageA === null || stageB === null) {
    return { score: NEUTRAL, note: "Startup stage not specified by both of you." };
  }
  const distance = Math.abs(stageA - stageB);
  const score = byDistance(distance, [100, 78, 55, 35, 22]);
  const note =
    distance === 0
      ? `You're both at "${a.startup_stage}".`
      : distance === 1
        ? "Adjacent stages — close enough to move at the same speed."
        : "Different stages; expectations about pace and commitment may diverge.";
  return { score, note };
}

function scoreCommitment(a: Profile, b: Profile): { score: number; note: string } {
  const availA = indexIn(AVAILABILITY, a.availability);
  const availB = indexIn(AVAILABILITY, b.availability);
  if (availA === null || availB === null) {
    return { score: NEUTRAL, note: "Availability not specified by both of you." };
  }
  const distance = Math.abs(availA - availB);
  const score = byDistance(distance, [100, 70, 42, 25]);
  const note =
    distance === 0
      ? `You can both commit "${a.availability}".`
      : distance === 1
        ? "Slightly different commitment levels — worth an explicit conversation."
        : "Big gap in available hours. This is the most common reason founding teams break up.";
  return { score, note };
}

function scoreTimezone(a: Profile, b: Profile): { score: number; note: string } {
  const offsetA = timezoneOffset(a.timezone);
  const offsetB = timezoneOffset(b.timezone);
  if (offsetA === null || offsetB === null) {
    return { score: NEUTRAL, note: "Timezone not specified by both of you." };
  }
  const hours = Math.abs(offsetA - offsetB);
  const score = hours <= 2 ? 100 : hours <= 4 ? 82 : hours <= 6 ? 62 : hours <= 8 ? 42 : 25;
  const note =
    hours <= 2
      ? "Same working hours — you can pair in real time."
      : hours <= 6
        ? `${Math.round(hours)}h apart; expect a few hours of daily overlap.`
        : `${Math.round(hours)}h apart. You'll need to run mostly async.`;
  return { score, note };
}

function scoreRisk(a: Profile, b: Profile): { score: number; note: string } {
  const riskA = indexIn(RISK_TOLERANCES, a.risk_tolerance);
  const riskB = indexIn(RISK_TOLERANCES, b.risk_tolerance);
  if (riskA === null || riskB === null) {
    return { score: NEUTRAL, note: "Risk appetite not specified by both of you." };
  }
  const distance = Math.abs(riskA - riskB);
  const score = byDistance(distance, [100, 78, 50, 28]);
  const note =
    distance === 0
      ? `You share a "${a.risk_tolerance}" appetite for risk.`
      : distance === 1
        ? "Close on risk — one of you will be the brake, which is healthy."
        : "Very different risk appetites; align on runway and fundraising early.";
  return { score, note };
}

function scoreCommunication(a: Profile, b: Profile): { score: number; note: string } {
  const commA = a.communication_style;
  const commB = b.communication_style;
  if (!commA || !commB) {
    return { score: NEUTRAL, note: "Communication style not specified by both of you." };
  }
  if (commA === commB) return { score: 100, note: `You both prefer "${commA}".` };
  const flexible = "Flexible" satisfies (typeof COMMUNICATION_STYLES)[number];
  if (commA === flexible || commB === flexible) {
    return { score: 85, note: "One of you is flexible, so cadence should be easy to settle." };
  }
  return {
    score: 55,
    note: `Different rhythms — ${commA} vs ${commB}. Agree on a weekly cadence up front.`,
  };
}

const STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "have",
  "has",
  "are",
  "was",
  "were",
  "will",
  "would",
  "can",
  "could",
  "should",
  "want",
  "wants",
  "our",
  "out",
  "not",
  "but",
  "you",
  "your",
  "who",
  "how",
  "why",
  "what",
  "when",
  "where",
  "into",
  "onto",
  "than",
  "then",
  "them",
  "they",
  "his",
  "her",
  "its",
  "about",
  "more",
  "most",
  "some",
  "such",
  "only",
  "just",
  "also",
  "very",
  "any",
  "all",
  "one",
  "two",
  "get",
  "got",
  "make",
  "made",
  "like",
  "using",
  "use",
  "used",
  "build",
  "building",
  "help",
  "helping",
  "people",
  "world",
  "startup",
  "company",
  "business",
  "idea",
]);

function keywords(...texts: Array<string | null | undefined>): Set<string> {
  const tokens = texts
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .split(/[^a-z0-9+#]+/)
    .filter((token) => token.length > 2 && !STOPWORDS.has(token));
  return new Set(tokens);
}

function scoreVision(a: Profile, b: Profile): { score: number; note: string; shared: string[] } {
  const keysA = keywords(a.vision_statement, a.goals, a.startup_idea);
  const keysB = keywords(b.vision_statement, b.goals, b.startup_idea);

  if (keysA.size < 3 || keysB.size < 3) {
    return {
      score: NEUTRAL,
      note: "Not enough written about vision and goals to compare yet.",
      shared: [],
    };
  }

  const shared = [...keysA].filter((token) => keysB.has(token));
  const smaller = Math.min(keysA.size, keysB.size);
  const ratio = shared.length / smaller;
  // Any real thematic overlap in free text is meaningful; 35% is already strong.
  const score = clamp(35 + Math.min(1, ratio / 0.35) * 65);
  const note =
    shared.length === 0
      ? "No obvious themes in common yet — read each other's vision before reaching out."
      : `Shared themes: ${shared.slice(0, 5).join(", ")}.`;
  return { score, note, shared: shared.slice(0, 8) };
}

/* --------------------------------- engine -------------------------------- */

export function computeCompatibility(a: Profile, b: Profile): Compatibility {
  const skills = scoreSkills(a, b);
  const roles = scoreRoles(a, b);
  const industry = scoreIndustry(a, b);
  const stage = scoreStage(a, b);
  const commitment = scoreCommitment(a, b);
  const timezone = scoreTimezone(a, b);
  const risk = scoreRisk(a, b);
  const communication = scoreCommunication(a, b);
  const vision = scoreVision(a, b);

  const dimensions: Dimension[] = [
    { key: "skills", label: "Skills complementarity", weight: WEIGHTS.skills, ...pick(skills) },
    { key: "roles", label: "Role split", weight: WEIGHTS.roles, ...roles },
    { key: "industry", label: "Industry alignment", weight: WEIGHTS.industry, ...industry },
    { key: "commitment", label: "Commitment level", weight: WEIGHTS.commitment, ...commitment },
    { key: "stage", label: "Stage alignment", weight: WEIGHTS.stage, ...stage },
    { key: "timezone", label: "Timezone overlap", weight: WEIGHTS.timezone, ...timezone },
    { key: "risk", label: "Risk appetite", weight: WEIGHTS.risk, ...risk },
    {
      key: "communication",
      label: "Communication style",
      weight: WEIGHTS.communication,
      ...communication,
    },
    { key: "vision", label: "Vision & goals", weight: WEIGHTS.vision, ...pick(vision) },
  ];

  const score = clamp(
    dimensions.reduce((total, dimension) => total + dimension.score * dimension.weight, 0),
  );

  const strengths = dimensions
    .filter((dimension) => dimension.score >= 78)
    .sort((x, y) => y.score * y.weight - x.score * x.weight)
    .map((dimension) => dimension.note);

  const watchouts = dimensions
    .filter((dimension) => dimension.score <= 45)
    .sort((x, y) => x.score * y.weight - y.score * x.weight)
    .map((dimension) => dimension.note);

  return {
    score,
    dimensions,
    sharedSkills: skills.shared,
    complementarySkills: skills.complementary,
    strengths,
    watchouts,
    conversationStarters: buildConversationStarters(a, b, skills, vision.shared),
  };
}

function pick<T extends { score: number; note: string }>(
  value: T,
): { score: number; note: string } {
  return { score: value.score, note: value.note };
}

function buildConversationStarters(
  a: Profile,
  b: Profile,
  skills: { shared: string[]; complementary: string[] },
  sharedThemes: string[],
): string[] {
  const starters: string[] = [];

  if (skills.complementary.length > 0) {
    starters.push(
      `Ask how they'd approach ${skills.complementary.slice(0, 2).join(" and ")} for your idea.`,
    );
  }
  if (sharedThemes.length > 0) {
    starters.push(`You both wrote about "${sharedThemes[0]}" — compare notes on why.`);
  }
  if (a.industry && a.industry === b.industry) {
    starters.push(`Trade takes on what's actually broken in ${a.industry} right now.`);
  }
  if (b.startup_idea?.trim()) {
    starters.push("Ask what they've already validated about their idea, and what surprised them.");
  }
  if (a.availability && b.availability && a.availability !== b.availability) {
    starters.push("Get concrete about hours per week before talking equity.");
  }
  if (starters.length < 3) {
    starters.push("Ask what made their last project fail, and what they'd do differently.");
    starters.push("Compare what each of you wants to be true in 12 months.");
  }

  return starters.slice(0, 4);
}

export function scoreTone(score: number): { label: string; className: string } {
  if (score >= 80) return { label: "Excellent match", className: "text-success" };
  if (score >= 65) return { label: "Strong match", className: "text-accent" };
  if (score >= 50) return { label: "Worth exploring", className: "text-warning" };
  return { label: "Low compatibility", className: "text-muted-foreground" };
}
