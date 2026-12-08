import type { Patient } from "@/engine/types";

/**
 * Demo personas. Utilization figures are what the member has already consumed
 * this policy year — they drive the limit and sub-limit outcomes.
 */
export const PATIENTS: Patient[] = [
  {
    id: "ahmed",
    name: "Ahmed Al Mansoori",
    age: 58,
    sex: "M",
    memberId: "GU-88412-07",
    emiratesId: "784-1968-XXXXXXX-1",
    policyId: "gu-emerald",
    conditions: [
      { icd: "E11.9", label: "Type 2 diabetes mellitus" },
      { icd: "I10", label: "Essential hypertension" },
    ],
    utilization: {
      annualUsed: 48_250,
      categoryUsed: { dental: 1_200 },
      sessionsUsed: { physiotherapy: 12 },
    },
    sampleRx: [
      "Metformin 500mg 1-0-1 x 30 days",
      "Lipitor 20mg 0-0-1",
      "Ozempic 1mg weekly",
      "HbA1c",
      "MRI lumbar spine",
      "Physiotherapy x 6 sessions",
      "Multivitamin syrup",
    ].join("\n"),
  },
  {
    id: "fatima",
    name: "Fatima Al Hashimi",
    age: 29,
    sex: "F",
    memberId: "FT-20931-44",
    emiratesId: "784-1997-XXXXXXX-6",
    policyId: "ft-ebp",
    conditions: [{ icd: "Z34.0", label: "Supervision of normal first pregnancy" }],
    utilization: {
      annualUsed: 9_750,
      categoryUsed: { pharmacy: 1_380 },
      sessionsUsed: {},
    },
    sampleRx: [
      "Clexane 40mg x 10 syringes",
      "Folic acid 5mg once daily",
      "Obstetric ultrasound growth scan",
      "GP consultation",
    ].join("\n"),
  },
  {
    id: "rajesh",
    name: "Rajesh Nair",
    age: 41,
    sex: "M",
    memberId: "FT-31877-02",
    emiratesId: "784-1985-XXXXXXX-3",
    policyId: "ft-ebp",
    conditions: [],
    utilization: {
      annualUsed: 2_100,
      categoryUsed: { pharmacy: 240 },
      sessionsUsed: {},
    },
    sampleRx: [
      "Wegovy 2.4mg weekly",
      "CT brain",
      "Complete blood count",
      "Ventolin inhaler",
    ].join("\n"),
  },
  {
    id: "mariam",
    name: "Mariam Al Suwaidi",
    age: 7,
    sex: "F",
    memberId: "GU-90233-18",
    emiratesId: "784-2019-XXXXXXX-9",
    policyId: "gu-emerald",
    conditions: [{ icd: "J45.909", label: "Asthma, unspecified" }],
    utilization: {
      annualUsed: 3_600,
      categoryUsed: {},
      sessionsUsed: {},
    },
    sampleRx: [
      "Ventolin inhaler",
      "Montelukast 4mg chewable",
      "Flu vaccine",
      "Dental scaling",
    ].join("\n"),
  },
];

export const PATIENTS_BY_ID: Record<string, Patient> = Object.fromEntries(
  PATIENTS.map((p) => [p.id, p]),
);
