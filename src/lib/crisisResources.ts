export type CrisisResource = {
  name: string;
  localName?: string;
  phone: string;
  description: string;
};

// Regional safety lines per SRS 2.1 / 4.2 ("Critical Safety Mandate").
// Numbers should be reverified periodically against official sources.
export const SRI_LANKA_CRISIS_RESOURCES: CrisisResource[] = [
  {
    name: "Sumithrayo",
    phone: "011 2 696 666",
    description: "Confidential emotional support helpline, available every day.",
  },
  {
    name: "National Institute of Mental Health",
    localName: "NIMH Sri Lanka",
    phone: "1926",
    description: "National mental health helpline, 24 hours a day.",
  },
  {
    name: "CCC Foundation Sri Lanka",
    phone: "1333",
    description: "Courage, Compassion, Commitment — crisis and mental health support line.",
  },
];
