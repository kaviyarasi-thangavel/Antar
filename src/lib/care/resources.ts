export interface CrisisResource {
  id: string;
  name: string;
  number: string;
  availability: string;
  description: string;
  category: "crisis" | "general" | "specialty";
}

export const CRISIS_RESOURCES: CrisisResource[] = [
  {
    id: "kiran",
    name: "KIRAN Mental Health Helpline",
    number: "1800-599-0019",
    availability: "24/7 · Free",
    description: "Government of India. Multiple languages. Free toll-free.",
    category: "crisis",
  },
  {
    id: "vandrevala",
    name: "Vandrevala Foundation",
    number: "1860-2662-345",
    availability: "24/7 · Free",
    description: "Confidential support for anyone in emotional distress.",
    category: "crisis",
  },
  {
    id: "aasra",
    name: "AASRA",
    number: "9820466726",
    availability: "24/7",
    description: "Suicide prevention. Confidential and non-judgmental.",
    category: "crisis",
  },
  {
    id: "icall",
    name: "iCall",
    number: "9152987821",
    availability: "Mon–Sat · 8 AM – 10 PM",
    description: "Free counseling from trained mental health professionals.",
    category: "general",
  },
  {
    id: "nimhans",
    name: "NIMHANS Helpline",
    number: "080-46110007",
    availability: "24/7",
    description: "Psychosocial support from a premier mental health institute.",
    category: "general",
  },
];

export const EMERGENCY_NUMBER = "112"; // India universal emergency
