export const packageGuarantees = [
  '100% satisfaction guarantee',
  '100% moneyback guarantee',
  '100% custom artwork',
] as const;

export const standardPackageFeatures: readonly string[] = [
  ...packageGuarantees,
  'Written scope and deliverables before work begins',
  'Your approval before any extra work is billed',
];

export function comparisonFeatures(features: readonly string[], expanded: boolean) {
  if (expanded) return features;
  return [...new Set([...features.slice(0, 4), ...packageGuarantees])];
}
