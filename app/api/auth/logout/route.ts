import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  shouldUseSecureCookie,
  verifySameOrigin,
} from "@/lib/auth";
import type { ApiResponse, LogoutSuccess } from "@/lib/portfolio-schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export async function POST(request: Request): Promise<NextResponse> {
  if (!verifySameOrigin(request)) {
    const errorBody: ApiResponse<never> = {
      ok: false,
      error: {
        code: "ORIGIN_MISMATCH",
        message: "Cross-origin requests are not allowed.",
      },
    };
    return NextResponse.json(errorBody, {
      status: 403,
      headers: NO_STORE_HEADERS,
    });
  }

  const body: ApiResponse<LogoutSuccess> = {
    ok: true,
    data: {
      authenticated: false,
    },
  };

  const response = NextResponse.json(body, {
    status: 200,
    headers: NO_STORE_HEADERS,
  });

  response.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure: shouldUseSecureCookie(request),
  });

  return response;
}
