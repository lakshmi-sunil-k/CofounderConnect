/**
 * Seeds eighteen demo founders across design, law, computer engineering,
 * marketing, robotics, and data science so Discover and the compatibility
 * engine have a realistic pool to rank. The pool is weighted toward Seoul,
 * which is where the first users are.
 *
 * Each founder is a real end-user account: sign up through /auth/signup, then
 * write the profile row with that user's own JWT so row-level security accepts
 * the insert. The project API key alone cannot write; RLS keys off the user
 * token, which is why we can't shortcut this with the key on its own.
 *
 * Idempotent: an email that already exists falls back to sign-in, and the
 * profile write upserts on user_id.
 *
 *   node scripts/seed-founders.mjs
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));

function loadEnv() {
  const env = {};
  try {
    const raw = readFileSync(resolve(here, "..", ".env"), "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
      if (match) env[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  } catch {
    // Fall through to process.env.
  }
  return { ...env, ...process.env };
}

const env = loadEnv();
const PROJECT_ID = env.BACKENLY_PROJECT_ID ?? env.VITE_BACKENLY_PROJECT_ID;
const API_KEY = env.BACKENLY_API_KEY ?? env.VITE_BACKENLY_API_KEY;
const API_URL = env.BACKENLY_URL ?? env.VITE_BACKENLY_URL ?? "https://backenly.com";

if (!PROJECT_ID || !API_KEY) {
  console.error("Missing BACKENLY_PROJECT_ID / BACKENLY_API_KEY (checked .env and process.env).");
  process.exit(1);
}

const PASSWORD = "SeedFounder!2026";

/**
 * The original three: 1 commercial + 2 engineering, built to score well against
 * each other. The fifteen after them widen the pool across disciplines so the
 * nine dimensions have real spread to work with — some pairs should score badly.
 */
const FOUNDERS = [
  {
    email: "priya.raman@example.com",
    full_name: "Priya Raman",
    headline: "Commercial co-founder — took a vertical SaaS product from 0 to $2M ARR",
    country: "United Kingdom",
    city: "London",
    age: 33,
    startup_stage: "Validating",
    skills: ["Sales", "Growth marketing", "Fundraising", "Business development"],
    technical_level: "Technical-curious",
    industry: "SaaS",
    years_experience: 10,
    languages: ["English", "Hindi"],
    funding_status: "Pre-seed",
    linkedin_url: "https://www.linkedin.com/in/example-priya-raman",
    portfolio_url: null,
    availability: "Full-time",
    work_style: "Remote-first",
    vision_statement:
      "Most vertical software is sold to operators who have never been asked what they need. I want to build the opposite: a company where the go-to-market motion is a research function, and the roadmap comes back out of it. I am looking for a technical partner who wants customer calls in their calendar, not shielded from them.",
    startup_idea:
      "Compliance and reporting workflow for mid-market logistics operators — the spreadsheets that move freight are still emailed around.",
    risk_tolerance: "Ambitious",
    communication_style: "Daily standups",
    timezone: "UTC+0",
    goals:
      "Find a technical co-founder in the next quarter, get ten design partners signed, and raise a pre-seed off real usage rather than a deck.",
  },
  {
    email: "daniel.okafor@example.com",
    full_name: "Daniel Okafor",
    headline: "Backend and infrastructure engineer — distributed systems, ex-payments",
    country: "Germany",
    city: "Berlin",
    age: 31,
    startup_stage: "Building MVP",
    skills: ["Backend", "DevOps", "Data engineering"],
    technical_level: "Deeply technical",
    industry: "Developer tools",
    years_experience: 9,
    languages: ["English", "German"],
    funding_status: "Bootstrapped",
    linkedin_url: "https://www.linkedin.com/in/example-daniel-okafor",
    portfolio_url: "https://github.com/example-danielokafor",
    availability: "Most of the week (25-40h)",
    work_style: "Remote-first",
    vision_statement:
      "I have spent nine years on systems where correctness mattered more than velocity, and I have watched teams lose both by choosing the wrong one first. I want to build infrastructure that stays boring under load, with a co-founder who can sell it without me having to translate what it does.",
    startup_idea:
      "Deterministic replay for production incidents — record the request graph, replay it locally against the same state.",
    risk_tolerance: "Balanced",
    communication_style: "Async & written",
    timezone: "UTC+1",
    goals:
      "Ship an MVP two engineers can run, get it into five teams that already feel the pain, and only then decide whether it is a company or a tool.",
  },
  {
    email: "mei.chen@example.com",
    full_name: "Mei Lin Chen",
    headline: "ML engineer — applied research, retrieval and evaluation systems",
    country: "Singapore",
    city: "Singapore",
    age: 29,
    startup_stage: "Building MVP",
    skills: ["Machine learning", "Research", "Backend"],
    technical_level: "Deeply technical",
    industry: "AI / ML",
    years_experience: 7,
    languages: ["English", "Mandarin"],
    funding_status: "Not raising yet",
    linkedin_url: "https://www.linkedin.com/in/example-mei-lin-chen",
    portfolio_url: "https://example.com/mei-chen-research",
    availability: "Part-time (10-25h)",
    work_style: "Flexible",
    vision_statement:
      "Most applied ML fails on evaluation, not modelling — teams ship something that demos well and cannot tell you when it degrades. I want to build products where the measurement is the product, and I would rather work with someone who is suspicious of benchmarks than impressed by them.",
    startup_idea:
      "Evaluation harness for retrieval systems: golden sets that maintain themselves as the corpus drifts.",
    risk_tolerance: "Balanced",
    communication_style: "Async & written",
    timezone: "UTC+8",
    goals:
      "Partner with someone commercial, keep the research bar high, and get to a paid pilot without hiring ahead of revenue.",
  },

  /* ------------------------------- design ------------------------------- */
  {
    email: "minjun.kim@example.com",
    full_name: "Minjun Kim",
    headline: "Product designer — design systems and 0-to-1 consumer interfaces",
    country: "South Korea",
    city: "Seoul",
    age: 30,
    startup_stage: "Validating",
    skills: ["Product design", "UX research", "Frontend"],
    technical_level: "Technical-curious",
    industry: "Consumer",
    years_experience: 8,
    languages: ["Korean", "English"],
    funding_status: "Not raising yet",
    linkedin_url: "https://www.linkedin.com/in/example-minjun-kim",
    portfolio_url: "https://example.com/minjun-kim",
    availability: "Full-time",
    work_style: "Hybrid",
    vision_statement:
      "Korean consumer apps are dense because density tests well in the first week and badly in the first year. I want to build products that stay legible at scale, and I would rather ship one screen that people understand than five that they tolerate. I design in code, so a co-founder never has to translate a spec back into a build.",
    startup_idea:
      "A household finance app for couples that shows one shared picture instead of two reconciled ones.",
    risk_tolerance: "Balanced",
    communication_style: "Daily standups",
    timezone: "UTC+9",
    goals:
      "Find a backend co-founder in Seoul, get a private beta into 200 households, and keep the team at two until retention proves itself.",
  },
  {
    email: "chaewon.yoon@example.com",
    full_name: "Chaewon Yoon",
    headline: "UX researcher — turns field interviews into product decisions",
    country: "South Korea",
    city: "Busan",
    age: 32,
    startup_stage: "Just an idea",
    skills: ["UX research", "Product design", "Content"],
    technical_level: "Non-technical",
    industry: "Healthtech",
    years_experience: 9,
    languages: ["Korean", "English", "Japanese"],
    funding_status: "Not raising yet",
    linkedin_url: "https://www.linkedin.com/in/example-chaewon-yoon",
    portfolio_url: "https://example.com/chaewon-yoon-research",
    availability: "Part-time (10-25h)",
    work_style: "Remote-first",
    vision_statement:
      "I have run research inside three companies that already knew what they wanted to hear, and the studies changed nothing. I want to start something where the research runs before the roadmap, not after it. Healthcare is where that gap costs the most, so that is where I want to work.",
    startup_idea:
      "Discharge follow-up for elderly patients — the first two weeks at home, where most readmissions are decided.",
    risk_tolerance: "Cautious",
    communication_style: "Frequent calls",
    timezone: "UTC+9",
    goals:
      "Validate the problem with thirty caregiver interviews before writing any code, then find a technical partner who will read all thirty.",
  },
  {
    email: "emily.carter@example.com",
    full_name: "Emily Carter",
    headline: "Brand and product designer — took two consumer apps through rebrand and relaunch",
    country: "United States",
    city: "Austin",
    age: 34,
    startup_stage: "Building MVP",
    skills: ["Product design", "Content", "Growth marketing"],
    technical_level: "Technical-curious",
    industry: "E-commerce",
    years_experience: 11,
    languages: ["English", "Spanish"],
    funding_status: "Friends & family",
    linkedin_url: "https://www.linkedin.com/in/example-emily-carter",
    portfolio_url: "https://example.com/emily-carter",
    availability: "Most of the week (25-40h)",
    work_style: "Remote-first",
    vision_statement:
      "Brand is not the coat of paint you apply once the product works — it is the reason someone gives you the second minute. I want a co-founder who treats positioning as a product decision, and I will happily own everything a customer sees while they own everything underneath.",
    startup_idea:
      "Resale infrastructure for independent apparel brands — returns become inventory instead of losses.",
    risk_tolerance: "Ambitious",
    communication_style: "Flexible",
    timezone: "UTC-6",
    goals:
      "Get the MVP in front of twenty brands this quarter and find a technical co-founder who has shipped a marketplace before.",
  },

  /* --------------------------------- law -------------------------------- */
  {
    email: "seoyeon.lee@example.com",
    full_name: "Seoyeon Lee",
    headline: "Corporate lawyer — venture financings, cap tables, and cross-border structuring",
    country: "South Korea",
    city: "Seoul",
    age: 36,
    startup_stage: "Validating",
    skills: ["Legal", "Operations", "Fundraising"],
    technical_level: "Non-technical",
    industry: "Fintech",
    years_experience: 12,
    languages: ["Korean", "English"],
    funding_status: "Pre-seed",
    linkedin_url: "https://www.linkedin.com/in/example-seoyeon-lee",
    portfolio_url: null,
    availability: "Most of the week (25-40h)",
    work_style: "Hybrid",
    vision_statement:
      "I have closed enough financings to know that most of the legal cost is re-typing the same facts into different documents. That is a software problem being solved by billable hours. I want a technical co-founder who finds that as offensive as I do, and I will bring the regulatory judgement that keeps the product legal in two jurisdictions.",
    startup_idea:
      "Cap table and financing document automation for Korean startups raising from overseas funds.",
    risk_tolerance: "Balanced",
    communication_style: "Daily standups",
    timezone: "UTC+9",
    goals:
      "Leave the firm once ten clients commit to the beta, and find a co-founder who can build the document engine without me spec'ing every clause.",
  },
  {
    email: "james.whitfield@example.com",
    full_name: "James Whitfield",
    headline: "Regulatory counsel turned operator — fintech licensing and compliance",
    country: "United Kingdom",
    city: "London",
    age: 39,
    startup_stage: "Just an idea",
    skills: ["Legal", "Operations", "Business development"],
    technical_level: "Non-technical",
    industry: "Fintech",
    years_experience: 14,
    languages: ["English", "French"],
    funding_status: "Not raising yet",
    linkedin_url: "https://www.linkedin.com/in/example-james-whitfield",
    portfolio_url: null,
    availability: "Nights & weekends",
    work_style: "In-person",
    vision_statement:
      "I spent a decade telling founders what they could not do, and the good ones always came back with a version I had not thought of. I want to be on the other side of that conversation now. Compliance is a moat if you build it early and a tax if you bolt it on, and I know exactly which one most teams are choosing.",
    startup_idea:
      "Licensing-as-infrastructure for fintechs entering the UK — the permissions, the audit trail, and the filings in one place.",
    risk_tolerance: "Cautious",
    communication_style: "Frequent calls",
    timezone: "UTC+0",
    goals:
      "Test the idea against five founders I already advise, and find a technical partner before I give up the day job.",
  },

  /* -------------------------- computer engineering ---------------------- */
  {
    email: "jiho.park@example.com",
    full_name: "Jiho Park",
    headline: "Systems engineer — distributed backends and low-latency infrastructure",
    country: "South Korea",
    city: "Seongnam",
    age: 33,
    startup_stage: "Building MVP",
    skills: ["Backend", "DevOps", "Data engineering"],
    technical_level: "Deeply technical",
    industry: "Developer tools",
    years_experience: 10,
    languages: ["Korean", "English"],
    funding_status: "Bootstrapped",
    linkedin_url: "https://www.linkedin.com/in/example-jiho-park",
    portfolio_url: "https://github.com/example-jihopark",
    availability: "Full-time",
    work_style: "Remote-first",
    vision_statement:
      "Every platform team I have joined was rebuilding the same three things badly, under different names. I want to build the version that is boring enough to trust and small enough to read. What I do not want is to be the person who also has to find the customers — I have tried, and I am bad at it.",
    startup_idea:
      "A deployment layer for teams that outgrew a single region but cannot justify a platform team yet.",
    risk_tolerance: "Ambitious",
    communication_style: "Async & written",
    timezone: "UTC+9",
    goals:
      "Find a commercial co-founder who will own revenue completely, ship to fifty teams, and stay bootstrapped for as long as that is possible.",
  },
  {
    email: "jiwoo.han@example.com",
    full_name: "Jiwoo Han",
    headline: "Full-stack engineer — mobile-first products, ex-fintech platform team",
    country: "South Korea",
    city: "Seoul",
    age: 28,
    startup_stage: "Validating",
    skills: ["Mobile", "Frontend", "Backend"],
    technical_level: "Technical",
    industry: "Fintech",
    years_experience: 6,
    languages: ["Korean", "English"],
    funding_status: "Not raising yet",
    linkedin_url: "https://www.linkedin.com/in/example-jiwoo-han",
    portfolio_url: "https://github.com/example-jiwoohan",
    availability: "Most of the week (25-40h)",
    work_style: "Hybrid",
    vision_statement:
      "I can take a product from an empty repository to something on the App Store on my own, which is exactly why I keep building things nobody asked for. I am looking for a partner with a distribution instinct, not another engineer. My bar is simple: someone who has sold something hard before.",
    startup_idea:
      "A savings product for people paid irregularly — freelancers, delivery riders, tutors.",
    risk_tolerance: "Ambitious",
    communication_style: "Flexible",
    timezone: "UTC+9",
    goals:
      "Find a commercial co-founder within three months, get to a thousand active users, and keep my job until that number is real.",
  },
  {
    email: "hyunwoo.lim@example.com",
    full_name: "Hyunwoo Lim",
    headline: "Embedded systems engineer — firmware, real-time control, hardware bring-up",
    country: "South Korea",
    city: "Incheon",
    age: 35,
    startup_stage: "Building MVP",
    skills: ["Hardware", "Backend", "Research"],
    technical_level: "Deeply technical",
    industry: "Hardware",
    years_experience: 12,
    languages: ["Korean", "English"],
    funding_status: "Friends & family",
    linkedin_url: "https://www.linkedin.com/in/example-hyunwoo-lim",
    portfolio_url: null,
    availability: "Full-time",
    work_style: "In-person",
    vision_statement:
      "Hardware startups fail on the second unit, not the first — the demo works and the factory does not. I have taken three products through certification and I know where the money disappears. I want a co-founder who understands that our timeline is set by lead times, not sprints.",
    startup_idea:
      "Retrofit sensor kits for legacy factory equipment, so small manufacturers get uptime data without replacing machines.",
    risk_tolerance: "Balanced",
    communication_style: "Daily standups",
    timezone: "UTC+9",
    goals:
      "Get twenty units running in two factories, prove the payback period on paper, and then raise.",
  },

  /* --------------------------- business marketing ----------------------- */
  {
    email: "subin.choi@example.com",
    full_name: "Subin Choi",
    headline: "Growth marketer — performance and lifecycle for consumer subscription apps",
    country: "South Korea",
    city: "Seoul",
    age: 29,
    startup_stage: "Validating",
    skills: ["Growth marketing", "Content", "Sales"],
    technical_level: "Technical-curious",
    industry: "Consumer",
    years_experience: 7,
    languages: ["Korean", "English"],
    funding_status: "Not raising yet",
    linkedin_url: "https://www.linkedin.com/in/example-subin-choi",
    portfolio_url: null,
    availability: "Full-time",
    work_style: "Hybrid",
    vision_statement:
      "I have taken two subscription apps past a hundred thousand paying users, and both times the growth came from fixing the first session, not from buying more of it. I want to build something where I own the whole funnel from the start. I need a technical co-founder who will let me instrument everything.",
    startup_idea:
      "A Korean-language learning product for the diaspora, built around speaking rather than grammar drills.",
    risk_tolerance: "All-in",
    communication_style: "Daily standups",
    timezone: "UTC+9",
    goals:
      "Quit in three months regardless, find a technical co-founder before then, and get to paid users inside the first quarter.",
  },
  {
    email: "sehun.oh@example.com",
    full_name: "Sehun Oh",
    headline: "B2B sales and partnerships — enterprise SaaS, ex-strategy consulting",
    country: "South Korea",
    city: "Seoul",
    age: 37,
    startup_stage: "Validating",
    skills: ["Sales", "Business development", "Finance", "Fundraising"],
    technical_level: "Non-technical",
    industry: "SaaS",
    years_experience: 13,
    languages: ["Korean", "English", "Mandarin"],
    funding_status: "Pre-seed",
    linkedin_url: "https://www.linkedin.com/in/example-sehun-oh",
    portfolio_url: null,
    availability: "Full-time",
    work_style: "Hybrid",
    vision_statement:
      "Selling enterprise software in Korea is a relationship business that pretends to be a product business, and most foreign entrants get that backwards. I have the relationships and I know what they are worth. What I do not have is someone who can build the thing I keep promising, which is why I stopped promising it.",
    startup_idea:
      "Procurement workflow for mid-market manufacturers — the approval chain that still runs on Kakao and email.",
    risk_tolerance: "Ambitious",
    communication_style: "Frequent calls",
    timezone: "UTC+9",
    goals:
      "Sign three letters of intent before writing a line of code, then find a technical co-founder who wants to be in those meetings.",
  },
  {
    email: "olivia.bennett@example.com",
    full_name: "Olivia Bennett",
    headline: "Marketing lead — category creation and demand generation for B2B SaaS",
    country: "United States",
    city: "San Francisco",
    age: 33,
    startup_stage: "Just an idea",
    skills: ["Growth marketing", "Content", "Business development"],
    technical_level: "Technical-curious",
    industry: "SaaS",
    years_experience: 10,
    languages: ["English"],
    funding_status: "Not raising yet",
    linkedin_url: "https://www.linkedin.com/in/example-olivia-bennett",
    portfolio_url: "https://example.com/olivia-bennett",
    availability: "Nights & weekends",
    work_style: "Remote-first",
    vision_statement:
      "I have built the demand engine for two companies that got acquired before they figured out what they were, and I do not want to do that a third time for someone else. Positioning is the first product decision, not a launch task. I am looking for a technical co-founder who wants to argue about it with me.",
    startup_idea:
      "Competitive intelligence for go-to-market teams — what changed in your market this week, sourced and cited.",
    risk_tolerance: "Balanced",
    communication_style: "Async & written",
    timezone: "UTC-8",
    goals:
      "Find a technical co-founder to prototype with on evenings, and only go full-time when there is something to sell.",
  },

  /* --------------------------- robotics engineering --------------------- */
  {
    email: "haeun.jung@example.com",
    full_name: "Haeun Jung",
    headline: "Robotics engineer — motion planning and manipulation, KAIST lab spinout",
    country: "South Korea",
    city: "Daejeon",
    age: 31,
    startup_stage: "Building MVP",
    skills: ["Hardware", "Research", "Machine learning"],
    technical_level: "Deeply technical",
    industry: "Hardware",
    years_experience: 8,
    languages: ["Korean", "English"],
    funding_status: "Friends & family",
    linkedin_url: "https://www.linkedin.com/in/example-haeun-jung",
    portfolio_url: "https://example.com/haeun-jung-robotics",
    availability: "Full-time",
    work_style: "In-person",
    vision_statement:
      "The manipulation problem is solved well enough for structured tasks, and almost nobody outside research is using it. The gap is integration, not intelligence. I want to take one narrow task, make it reliable enough to sell, and find a co-founder who will keep me from generalising too early.",
    startup_idea:
      "Bin-picking cells for small electronics assembly lines that cannot afford a systems integrator.",
    risk_tolerance: "Ambitious",
    communication_style: "Daily standups",
    timezone: "UTC+9",
    goals:
      "Get a cell running on a customer floor for ninety days without me on site, then raise a seed against that uptime number.",
  },
  {
    email: "arjun.nair@example.com",
    full_name: "Arjun Nair",
    headline: "Robotics and controls engineer — autonomous ground vehicles, warehouse automation",
    country: "India",
    city: "Bengaluru",
    age: 30,
    startup_stage: "Validating",
    skills: ["Hardware", "Machine learning", "Backend"],
    technical_level: "Deeply technical",
    industry: "Hardware",
    years_experience: 8,
    languages: ["English", "Hindi"],
    funding_status: "Bootstrapped",
    linkedin_url: "https://www.linkedin.com/in/example-arjun-nair",
    portfolio_url: "https://github.com/example-arjunnair",
    availability: "Most of the week (25-40h)",
    work_style: "Hybrid",
    vision_statement:
      "Warehouse robots in India fail for reasons the Western vendors never design for — power, dust, floors that are not flat, and operators who will not read a manual. I want to build for those constraints first, because a system that survives here works anywhere. I need a partner who can sell to logistics operators, which is its own kind of hard.",
    startup_idea:
      "Low-cost autonomous tuggers for mid-size warehouses, built to run on uneven floors and unreliable power.",
    risk_tolerance: "Balanced",
    communication_style: "Async & written",
    timezone: "UTC+5:30",
    goals:
      "Run a paid pilot in two warehouses this year and find a commercial co-founder who already knows the operators.",
  },

  /* ------------------------------ data science -------------------------- */
  {
    email: "doyoon.kang@example.com",
    full_name: "Doyoon Kang",
    headline: "Data scientist — forecasting and causal inference for marketplaces",
    country: "South Korea",
    city: "Seoul",
    age: 32,
    startup_stage: "Validating",
    skills: ["Machine learning", "Data engineering", "Research"],
    technical_level: "Deeply technical",
    industry: "Marketplace",
    years_experience: 9,
    languages: ["Korean", "English"],
    funding_status: "Not raising yet",
    linkedin_url: "https://www.linkedin.com/in/example-doyoon-kang",
    portfolio_url: "https://github.com/example-doyoonkang",
    availability: "Part-time (10-25h)",
    work_style: "Remote-first",
    vision_statement:
      "I have watched three companies make expensive decisions from dashboards that could not tell correlation from anything else. The useful work is unglamorous: define the metric, defend it, and refuse to ship a model nobody can audit. I want a co-founder who will push back on my numbers rather than repeat them to investors.",
    startup_idea:
      "Demand forecasting for local service marketplaces, priced for businesses that cannot hire a data team.",
    risk_tolerance: "Cautious",
    communication_style: "Async & written",
    timezone: "UTC+9",
    goals:
      "Keep consulting until there is a paying customer, then go full-time with a commercial partner who already has the pipeline.",
  },
  {
    email: "yujin.shin@example.com",
    full_name: "Yujin Shin",
    headline: "Applied ML engineer — computer vision for industrial inspection",
    country: "South Korea",
    city: "Daejeon",
    age: 27,
    startup_stage: "Just an idea",
    skills: ["Machine learning", "Research", "Data engineering"],
    technical_level: "Technical",
    industry: "AI / ML",
    years_experience: 5,
    languages: ["Korean", "English"],
    funding_status: "Not raising yet",
    linkedin_url: "https://www.linkedin.com/in/example-yujin-shin",
    portfolio_url: "https://example.com/yujin-shin",
    availability: "Nights & weekends",
    work_style: "Flexible",
    vision_statement:
      "Defect detection models demo at ninety-nine percent and then meet a factory where the lighting changes twice a day. I care about the second number, the one after deployment. I am early in my career and I would rather partner with someone more commercially experienced than pretend I can do both halves.",
    startup_idea:
      "Vision-based quality inspection that retrains itself from operator corrections instead of a labelling contract.",
    risk_tolerance: "Ambitious",
    communication_style: "Flexible",
    timezone: "UTC+9",
    goals:
      "Find a co-founder with factory relationships, get one line running a pilot, and leave my job once it is paid.",
  },
];

const base = `${API_URL.replace(/\/$/, "")}`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Longest 429 we will sit through before giving up and asking for a re-run. */
const MAX_BACKOFF_MS = 90_000;

/**
 * Auth signup is rate-limited per project, and seeding a pool trips it well
 * before the last founder. A 429 is a "come back later", not a failure, so we
 * wait it out — honouring Retry-After when the server sends one.
 */
async function call(url, { method = "POST", token, body, retries = 5 }) {
  const headers = { "Content-Type": "application/json", "x-api-key": API_KEY };
  if (token) headers["X-User-Token"] = token;

  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await response.text();
    let payload = null;
    try {
      payload = text ? JSON.parse(text) : null;
    } catch {
      payload = text;
    }

    if (response.status === 429 && attempt < retries) {
      const header = Number(response.headers.get("retry-after"));
      const wait = Number.isFinite(header) && header > 0 ? header * 1000 : 5000 * 2 ** attempt;
      // A short window is worth absorbing. A long one means the signup quota for
      // this window is spent, and the caller should stop rather than idle.
      if (wait > MAX_BACKOFF_MS) {
        return { ok: false, status: 429, payload, retryAfterMs: wait };
      }
      console.log(`       rate limited, retrying in ${Math.round(wait / 1000)}s`);
      await sleep(wait);
      continue;
    }

    return { ok: response.ok, status: response.status, payload };
  }
}

/**
 * Sign in first, and only sign up when there is no account.
 *
 * The order matters: signup is the rate-limited endpoint, so trying it first
 * spends quota on founders that were already seeded and makes a re-run cost as
 * much as the first one.
 */
async function session(founder) {
  const signin = await call(`${base}/api/v1/${PROJECT_ID}/auth/signin`, {
    body: { email: founder.email, password: PASSWORD },
  });

  let token = null;
  let user = null;

  if (signin.ok) {
    const fromSignin = signin.payload?.data ?? signin.payload;
    token = fromSignin?.token ?? fromSignin?.access_token ?? null;
    user = fromSignin?.user ?? null;
  } else {
    const signup = await call(`${base}/api/v1/${PROJECT_ID}/auth/signup`, {
      body: { email: founder.email, password: PASSWORD, name: founder.full_name },
    });
    if (!signup.ok) {
      const error = new Error(
        `auth failed (signin ${signin.status}, signup ${signup.status}): ` +
          JSON.stringify(signup.payload ?? signin.payload),
      );
      error.retryAfterMs = signup.retryAfterMs ?? null;
      throw error;
    }
    const fromSignup = signup.payload?.data ?? signup.payload;
    token = fromSignup?.token ?? fromSignup?.access_token ?? null;
    user = fromSignup?.user ?? null;
  }

  if (!token) throw new Error("no session token returned");

  if (!user?.id) {
    const me = await call(`${base}/api/v1/${PROJECT_ID}/auth/me`, { method: "GET", token });
    user = me.payload?.data ?? me.payload ?? null;
  }
  if (!user?.id) throw new Error("could not resolve user id");

  return { token, userId: user.id };
}

/**
 * Insert, or PATCH when the row already exists.
 *
 * PostgREST's `on_conflict` is not honoured here — Backenly answers a repeat
 * insert with a 23505 rather than merging — so idempotency is update-then-insert,
 * the same shape the app's client uses for `upsert()`.
 */
async function writeProfile(token, row) {
  const existing = await call(
    `${base}/api/v2/${PROJECT_ID}/profiles?select=user_id&user_id=eq.${row.user_id}`,
    { method: "GET", token },
  );
  const rows = Array.isArray(existing.payload) ? existing.payload : [];

  if (rows.length > 0) {
    return call(`${base}/api/v2/${PROJECT_ID}/profiles?user_id=eq.${row.user_id}`, {
      method: "PATCH",
      token,
      body: row,
    });
  }
  return call(`${base}/api/v2/${PROJECT_ID}/profiles`, { token, body: row });
}

async function seed(founder) {
  const { token, userId } = await session(founder);

  const { email, ...profile } = founder;
  const row = {
    ...profile,
    user_id: userId,
    is_public: true,
    onboarding_completed: true,
  };

  const write = await writeProfile(token, row);
  if (!write.ok) {
    throw new Error(`profile write ${write.status}: ${JSON.stringify(write.payload)}`);
  }
  return userId;
}

let seeded = 0;
let failures = 0;
let quotaSpent = null;
const pending = [];

for (const founder of FOUNDERS) {
  if (quotaSpent) {
    pending.push(founder.full_name);
    continue;
  }
  try {
    const id = await seed(founder);
    seeded++;
    console.log(`  ok   ${founder.full_name.padEnd(16)} ${founder.email}  user_id=${id}`);
  } catch (error) {
    if (error.retryAfterMs) {
      // Project-wide signup quota: every remaining founder would fail the same
      // way, so stop and report rather than burning through the list.
      quotaSpent = error.retryAfterMs;
      pending.push(founder.full_name);
      continue;
    }
    failures++;
    console.error(`  FAIL ${founder.full_name.padEnd(16)} ${error.message}`);
  }
  // Paced so the auth rate limit is mostly avoided rather than absorbed.
  await sleep(1500);
}

console.log(`\nSeeded ${seeded} of ${FOUNDERS.length} founders. Password for all: ${PASSWORD}`);
if (failures > 0) console.log(`${failures} failed outright — see above.`);
if (quotaSpent) {
  console.log(
    `\nSignup quota for this window is spent. Re-run in ~${Math.ceil(quotaSpent / 60_000)} min ` +
      `to finish the remaining ${pending.length}: ${pending.join(", ")}.\n` +
      `Founders already seeded are skipped on a re-run, so it costs no quota.`,
  );
}
process.exit(failures === 0 && !quotaSpent ? 0 : 1);
