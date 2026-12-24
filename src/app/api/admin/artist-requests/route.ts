import { listRequests } from "@/lib/profiles/requests";
import { staffRoute } from "@/lib/profiles/staff";

// GET /api/admin/artist-requests — open requests from verified artists, oldest first
export async function GET() {
  return staffRoute(() => listRequests());
}
