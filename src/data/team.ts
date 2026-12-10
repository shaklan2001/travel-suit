import { PROCESSES } from "./book";
import type { AgentCard } from "./types";

export type Gender = "f" | "m";

export interface Persona {
  /** Full name shown on the roster. */
  name: string;
  /** Job title. Defaults to the agent's own name when that name is a function, not a person. */
  title?: string;
  gender: Gender;
  /** Optional portrait in /public. When absent the illustrated portrait is drawn from the seed. */
  photo?: string;
}

/**
 * The team behind every agent, keyed by agent id. Agents whose name is already a first name
 * (Aarav, Meera, Ravi…) keep it, so what the traveller hears on a call matches the roster.
 */
export const TEAM: Record<string, Persona> = {
  // Corporate travel desk — flight path first; hotel itineraries are phase 2
  email_classifier: { name: "Diya Kapoor", title: "Intent Router", gender: "f" },
  email_extractor: { name: "Aarav Mehta", title: "Trip Extractor", gender: "m" },
  case_linker: { name: "Ishaan Rao", title: "Case Linker", gender: "m" },
  policy_guard: { name: "Tanvi Joshi", title: "Policy Guard", gender: "f" },
  flight_options: { name: "Meera Iyer", title: "Flight Search", gender: "f" },
  fare_revalidator: { name: "Vihaan Malhotra", title: "Fare Check", gender: "m" },
  booking_payload: { name: "Sara Fernandes", title: "Booking Builder", gender: "f" },
  reply_composer: { name: "Anika Sharma", title: "Reply Writer", gender: "f" },
  orchestrator: { name: "Kabir Sethi", title: "Desk Lead", gender: "m" },
  // Forex
  desk: { name: "Riya Desai", gender: "f" },
  ravi: { name: "Ravi Menon", title: "Forex Sales", gender: "m" },
  rate: { name: "Arjun Nair", gender: "m" },
  branch: { name: "Kavya Reddy", gender: "f" },
  // Tour care
  "group-care": { name: "Ravi Kulkarni", title: "Group Tour Care", gender: "m" },
  "private-care": { name: "Ravi Kulkarni", title: "Private Tour Care", gender: "m" },
  // Booking management
  "bk-voice": { name: "Aanya Kapoor", title: "Booking Agent", gender: "f" },
  "bk-whatsapp": { name: "Rhea Mathur", title: "WhatsApp Booking", gender: "f" },
  "bk-concierge": { name: "Isha Raman", title: "Travel Concierge", gender: "f" },
  "bk-search": { name: "Om Prakash", gender: "m" },
  "bk-pricing": { name: "Varun Sood", gender: "m" },
  "bk-pay": { name: "Meher Gill", gender: "f" },
  "bk-supplier": { name: "Dhruv Kohli", gender: "m" },
  "bk-change": { name: "Lavanya Iyer", gender: "f" },
  "bk-comms": { name: "Arnav Sinha", gender: "m" },
  "bk-summary": { name: "Naina Bhatt", gender: "f" },
  // Concierge
  "cg-voice": { name: "Isha Raman", title: "AI Concierge · voice", gender: "f" },
  "cg-chat": { name: "Leena Pinto", title: "AI Concierge · WhatsApp", gender: "f" },
  "cg-intent": { name: "Rehan Ahmed", gender: "m" },
  "cg-router": { name: "Mansi Joshi", gender: "f" },
  "cg-sla": { name: "Ketan Shah", gender: "m" },
  "cg-recovery": { name: "Nandini Rao", gender: "f" },
  "cg-safety": { name: "Dev Malik", gender: "m" },
  "cg-booking": { name: "Alina George", gender: "f" },
  "dr-voice": { name: "Tara Mehta", title: "Disruption desk · voice", gender: "f" },
  "dr-chat": { name: "Kabir Sethi", title: "Disruption desk · WhatsApp", gender: "m" },
  "dr-intake": { name: "Pooja Nair", gender: "f" },
  "dr-impact": { name: "Siddharth Rao", gender: "m" },
  "dr-rebook": { name: "Meera Kulkarni", gender: "f" },
  "dr-refund": { name: "Aditya Bose", gender: "m" },
  "dr-care": { name: "Ritu Fernandes", gender: "f" },
  "dr-sla": { name: "Nikhil Arora", gender: "m" },
  "up-voice": { name: "Sneha Kapoor", title: "Offers · voice", gender: "f" },
  "up-chat": { name: "Varun Desai", title: "Offers · WhatsApp", gender: "m" },
  "up-select": { name: "Aisha Khan", gender: "f" },
  "up-price": { name: "Rohan Gupta", gender: "m" },
  "up-context": { name: "Divya Menon", gender: "f" },
  "up-fulfil": { name: "Harsh Vora", gender: "m" },
  "up-lab": { name: "Zoya Mirza", gender: "f" },
  "lr-voice": { name: "Ananya Krishnan", title: "Loyalty desk · voice", gender: "f" },
  "lr-chat": { name: "Rohan Shetty", title: "Loyalty desk · WhatsApp", gender: "m" },
  "lr-segment": { name: "Ishita Bajaj", gender: "f" },
  "lr-trigger": { name: "Karthik Nair", gender: "m" },
  "lr-points": { name: "Pallavi Ghosh", gender: "f" },
  "lr-tier": { name: "Arnav Kapoor", gender: "m" },
  "lr-contact": { name: "Shreya Dutta", gender: "f" },
  "lr-service": { name: "Manav Pillai", gender: "m" },
  // Pre-arrival
  "pa-voice": { name: "Tara Bhatia", title: "Pre-Arrival Agent", gender: "f" },
  "pa-dispatch": { name: "Kunal Arora", gender: "m" },
  "pa-verify": { name: "Sana Qureshi", gender: "f" },
  "pa-docs": { name: "Harsh Vora", gender: "m" },
  "pa-addons": { name: "Ira Deshmukh", gender: "f" },
  "pa-pms": { name: "Yash Menon", gender: "m" },
  "pa-authority": { name: "Pooja Nambiar", gender: "f" },
  "pa-transfer": { name: "Zoya Khan", gender: "f" },
  // Reservations
  "res-voice": { name: "Neha Bansal", gender: "f" },
  pnr: { name: "Rohan Gupta", gender: "m" },
  sched: { name: "Aditya Verma", gender: "m" },
  refund: { name: "Pooja Agarwal", gender: "f" },
  scout: { name: "Zara Khan", gender: "f" },
  rank: { name: "Dev Chawla", gender: "m" },
  budget: { name: "Nikhil Saxena", gender: "m" },
  hold: { name: "Ira Banerjee", gender: "f" },
  care: { name: "Myra D'Souza", gender: "f" },
  triage: { name: "Kunal Bhatia", gender: "m" },
  liaison: { name: "Aisha Siddiqui", gender: "f" },
  resolution: { name: "Siddharth Pillai", gender: "m" },
  // Holidays
  planner: { name: "Kiara Singh", gender: "f" },
  advisor: { name: "Aryan Chopra", gender: "m" },
  matcher: { name: "Saanvi Gill", gender: "f" },
  itinerary: { name: "Reyansh Das", gender: "m" },
  estimate: { name: "Advait Hegde", gender: "m" },
  crm: { name: "Nisha Thakur", gender: "f" },
  "fare-compare": { name: "Yash Arora", gender: "m" },
  "stay-match": { name: "Avni Mishra", gender: "f" },
  "quote-builder": { name: "Karan Oberoi", gender: "m" },
  "doc-designer": { name: "Tara Sen", gender: "f" },
  // Call audit
  intake: { name: "Manav Jain", gender: "m" },
  stt: { name: "Shreya Ghosh", gender: "f" },
  qc: { name: "Rahul Dutta", gender: "m" },
  coach: { name: "Ananya Bose", gender: "f" },
};

export interface Identity {
  name: string;
  firstName: string;
  title: string;
  gender: Gender;
  /** Seed for the portrait. One person on several agents keeps one face. */
  seed: string;
  photo?: string;
}

export function identityOf(agent: AgentCard): Identity {
  const persona = TEAM[agent.id];
  if (!persona) {
    return { name: agent.name, firstName: agent.name.split(/[\s·]+/)[0], title: agent.role, gender: "f", seed: agent.id };
  }
  return {
    name: persona.name,
    firstName: persona.name.split(" ")[0],
    title: persona.title ?? agent.name.split(" · ")[0],
    gender: persona.gender,
    seed: persona.name,
    photo: persona.photo,
  };
}

const ALL_AGENTS: AgentCard[] = PROCESSES.flatMap((processModule) => processModule.agents);

/** The agents a workflow step names: "Meera", "Fare Compare · Stay Match", "Holiday Advisor call". */
export function agentsForLabel(label: string): AgentCard[] {
  const exact = ALL_AGENTS.find((agent) => agent.name === label);
  if (exact) {
    return [exact];
  }
  const parts = label.split(" · ").map((part) => ALL_AGENTS.find((agent) => agent.name === part));
  if (parts.length > 1 && parts.every(Boolean)) {
    return parts as AgentCard[];
  }
  const prefixed = ALL_AGENTS.find((agent) => label.startsWith(`${agent.name} `));
  return prefixed ? [prefixed] : [];
}
