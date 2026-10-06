import { handleContactRequest } from "@/lib/contact/requester-handler";
export const runtime = "nodejs";
export async function POST(request: Request) { return handleContactRequest(request, "staging"); }
