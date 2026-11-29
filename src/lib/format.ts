export function formatNaira(kobo: number): string {
  const naira = Math.round(kobo / 100);
  return `₦${naira.toLocaleString('en-NG')}`;
}

export function formatCondition(condition: string): string {
  const map: Record<string, string> = {
    BRAND_NEW: 'Brand New',
    OPEN_BOX: 'Open Box',
    UK_USED_GRADE_A: 'UK Used • Grade A',
    UK_USED_GRADE_B: 'UK Used • Grade B',
  };
  return map[condition] || condition;
}
