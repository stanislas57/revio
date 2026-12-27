import { requireUser } from "@/lib/auth";
import { uuidSchema } from "@/modules/social/schemas";

/**
 * Serves an end-of-session photo (D-109) to whoever may read it: RLS decides (author or friends, 24 hours, not
 * reported). Never cached by a shared cache.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ postId: string }> }) {
  const { postId } = await params;
  const id = uuidSchema.safeParse(postId);
  if (!id.success) return new Response(null, { status: 404 });
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("post_photos")
    .select("mime, data_base64")
    .eq("post_id", id.data)
    .limit(1);
  const photo = data?.[0];
  if (error || !photo) return new Response(null, { status: 404 });
  const mime = photo.mime === "image/webp" ? "image/webp" : "image/jpeg";
  return new Response(Buffer.from(String(photo.data_base64), "base64"), {
    headers: {
      "Content-Type": mime,
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
