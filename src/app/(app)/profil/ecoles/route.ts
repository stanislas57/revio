import { NextResponse, type NextRequest } from "next/server";
import { searchSchools } from "@/modules/profile/server/school-search";

/**
 * GET /profil/ecoles?q=…&type=…: school search as you type. A route rather than a Server Action: Server Actions
 * run one after the other, so each letter typed would wait for the previous search, and they cannot be cancelled.
 * Read-only, signed-in users only (`searchSchools` calls `requireUser()`), never cached by a shared cache.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const result = await searchSchools({ query: params.get("q"), kind: params.get("type") });
  return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
}
