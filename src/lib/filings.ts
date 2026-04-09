import { type FilingType } from "@/lib/types";

const filingLabels: Record<FilingType, string> = {
  notice_of_default: "Notice of Default",
  lis_pendens: "Lis Pendens",
  substitution_of_trustee: "Substitution of Trustee",
  notice_of_trustee_sale: "Notice of Trustee Sale",
};

const filingPriority: Record<FilingType, number> = {
  notice_of_trustee_sale: 4,
  notice_of_default: 3,
  lis_pendens: 2,
  substitution_of_trustee: 1,
};

export function getFilingLabel(filingType: FilingType) {
  return filingLabels[filingType];
}

export function compareFilingPriority(a: FilingType, b: FilingType) {
  return filingPriority[b] - filingPriority[a];
}

export function normalizeFilingType(rawType: string): FilingType | null {
  const value = rawType.trim().toLowerCase();

  if (value.includes("trustee sale") || value.includes("notice of sale")) {
    return "notice_of_trustee_sale";
  }

  if (value.includes("default")) {
    return "notice_of_default";
  }

  if (value.includes("lis pendens")) {
    return "lis_pendens";
  }

  if (value.includes("substitution")) {
    return "substitution_of_trustee";
  }

  return null;
}
