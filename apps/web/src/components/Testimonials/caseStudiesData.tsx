import type { ReactNode } from "react";

import RocketLaunchOutlinedIcon from "@mui/icons-material/RocketLaunchOutlined";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import CoffeeOutlinedIcon from "@mui/icons-material/CoffeeOutlined";

export interface CaseStudyResult {
  /** Short, measurable: "70%", "8 weeks", "1 day". */
  value: string;
  /** What it measures, a few words: "Faster site updates". */
  label: string;
}

export interface CaseStudy {
  id: string;
  /** Initials in the square badge, for example "SR". */
  badge: string;
  icon: ReactNode;
  /** Line beside the badge: who the story is about. */
  name: string;
  /** Line under the name: their situation, or industry and location. */
  meta: string;
  /** Exactly three labels. */
  tags: [string, string, string];
  /** The service name, one line on the card (about 30 characters). */
  title: string;
  /** Two lines on the card (about 100 characters): the story in a nutshell. */
  subtitle: string;
  /** The story's own headline, shown under the title in the pop-up. */
  headline: string;
  /** The problem, in the reader's own words. */
  challenge: string;
  /** What was done, step by step. */
  solution: string;
  /** What changed afterwards. */
  outcome: string;
  /**
   * Exactly three measured results. The first one is shown on the card, for
   * example "30% HIGHER STAKEHOLDER SATISFACTION"; all three show in the
   * pop-up.
   */
  results: [CaseStudyResult, CaseStudyResult, CaseStudyResult];
  /**
   * True while the story and numbers are drafts. Set to false once they are
   * real and verified; this removes the "illustrative example" note.
   */
  isExample?: boolean;
  ctaLabel: string;
  ctaHref: string;
}

export const caseStudies: CaseStudy[] = [
  {
    id: "deliver-project",
    badge: "SR",
    icon: <RocketLaunchOutlinedIcon />,
    name: "Small online retailer",
    meta: "Retail · Website rebuild",
    tags: ["Website", "Ownership", "Delivery"],
    title: "Deliver My Project",
    subtitle:
      "A shop owner took back control of the site, domain and code from a single freelancer.",
    headline: "A Website the Owner Truly Owns",
    challenge:
      "Every small change, from a new price to a holiday banner, waited days for the freelancer who built the site. The domain and hosting were in his name, and the owner had no copy of the code. When he went quiet for three weeks, the shop couldn't update its prices during its busiest month.",
    solution:
      "I started by finding out who owned what: the domain, the hosting and the code. We moved each one into the business's name and saved a copy of the code the owner could always open. Then I rebuilt the pages that changed most, so the owner could edit them without a developer, and wrote a one-page handover so any developer could pick the site up.",
    outcome:
      "The owner now updates prices and banners the same day. If a developer ever leaves, a new one can start from the handover page instead of from scratch.",
    results: [
      { value: "70%", label: "Faster site updates" },
      { value: "100%", label: "Accounts in the owner's name" },
      { value: "2 days", label: "To hand over to a new developer" },
    ],
    isExample: true,
    ctaLabel: "Start a Project",
    ctaHref: "#work-with-me",
  },
  {
    id: "mentor-me",
    badge: "ED",
    icon: <SchoolOutlinedIcon />,
    name: "Early-career developer",
    meta: "Mentorship · Frontend to full-stack",
    tags: ["Mentorship", "Full-stack", "Career"],
    title: "Mentor Me",
    subtitle:
      "A junior developer stuck in tutorials learned to plan, build, review and ship a real project.",
    headline: "From Tutorials to Shipping Code",
    challenge:
      "A junior developer had finished many courses but froze in front of a blank editor. At work, code reviews came back with long lists of comments they couldn't act on, and there was nobody to explain the reasons behind them.",
    solution:
      "We worked weekly on one real project. Each session followed the same loop: break the task into small steps, write the code, review it together, fix it, then ship it. Every session ended with one habit to practise, such as clear names, small commits or reading error messages calmly.",
    outcome:
      "In eight weeks they deployed their first full-stack app. At work they began taking on small tasks alone, and review comments became shorter and easier to act on.",
    results: [
      { value: "8 weeks", label: "To a first deployed app" },
      { value: "60%", label: "Fewer review comments" },
      { value: "6", label: "Small tasks led at work" },
    ],
    isExample: true,
    ctaLabel: "Explore Mentorship",
    ctaHref: "#mentorship",
  },
  {
    id: "coffee-with-me",
    badge: "FF",
    icon: <CoffeeOutlinedIcon />,
    name: "First-time founder",
    meta: "Conversation · Product idea",
    tags: ["Conversation", "Product idea", "Clarity"],
    title: "Coffee With Me",
    subtitle:
      "A first-time founder unsure what to build left with one clear, affordable first step.",
    headline: "From Vague Idea to First Step",
    challenge:
      "A first-time founder had quotes for the same idea that were wildly different. They didn't know what to ask, couldn't tell what was necessary, and were afraid of paying for things they didn't need or losing control of their own product.",
    solution:
      "Over one relaxed conversation we worked through three plain questions: who is this for, what is the smallest thing that would prove it works, and what must you own from day one. I sketched a first version on paper, listed what to leave out for now, and wrote down the questions to ask any developer.",
    outcome:
      "The founder chose a first version about 60% smaller than the original plan, asked developers sharper questions, and made sure the domain, code and accounts would be theirs from the start.",
    results: [
      { value: "60%", label: "Smaller first version" },
      { value: "1", label: "Conversation to get clarity" },
      { value: "4", label: "Questions to ask developers" },
    ],
    isExample: true,
    ctaLabel: "Let's Connect",
    ctaHref: "#contact",
  },
];
