import { NextResponse } from "next/server";
import { getAdminSession, isAuthConfigured } from "@/lib/auth";
import type { AdminSessionView, ApiResponse } from "@/lib/portfolio-schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export async function GET(): Promise<NextResponse> {
  const session = await getAdminSession();
  const configured = isAuthConfigured();

  const body: ApiResponse<AdminSessionView> = {
    ok: true,
    data: {
      authenticated: Boolean(session),
      configured,
      expiresAt: session ? new Date(session.exp * 1000).toISOString() : null,
    },
  };

  return NextResponse.json(body, {
    status: 200,
    headers: NO_STORE_HEADERS,
  });
}
