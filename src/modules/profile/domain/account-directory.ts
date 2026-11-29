/** Pure helpers for the founders' account directory (/admin/comptes). */

export type DirectoryRow = {
  email: string | null;
  username: string | null;
  display_name: string | null;
  school_name: string | null;
  created_at: string;
  last_sign_in_at: string | null;
};

export function matchesQuery(row: DirectoryRow, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [row.email, row.username, row.display_name, row.school_name].some((v) =>
    v?.toLowerCase().includes(q),
  );
}

export type DirectorySummary = { total: number; activeLast7Days: number; neverSignedIn: number };

export function summarize(rows: readonly DirectoryRow[], now: Date): DirectorySummary {
  const weekAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  return {
    total: rows.length,
    activeLast7Days: rows.filter((r) => r.last_sign_in_at && Date.parse(r.last_sign_in_at) >= weekAgo).length,
    neverSignedIn: rows.filter((r) => !r.last_sign_in_at).length,
  };
}
