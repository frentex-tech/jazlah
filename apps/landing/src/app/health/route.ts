import { db } from "@/server/session";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await db().ping();
    return new Response("ok");
  } catch {
    return new Response(null, { status: 503 });
  }
}
