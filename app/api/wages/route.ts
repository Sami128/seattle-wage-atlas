import { fetchSnapshot } from "../../../lib/source";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    return Response.json(await fetchSnapshot(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Seattle data could not be loaded." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
