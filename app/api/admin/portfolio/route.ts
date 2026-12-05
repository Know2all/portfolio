import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { getAdminSession, verifySameOrigin } from "@/lib/auth";
import {
  type ApiErrorPayload,
  type ApiResponse,
  type PortfolioContentResponse,
  validatePortfolioContent,
} from "@/lib/portfolio-schema";
import {
  PORTFOLIO_CACHE_TAG,
  PortfolioStorageError,
  readPortfolioContentWithMeta,
  resetPortfolioContent,
  writePortfolioContent,
} from "@/lib/portfolio-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PORTFOLIO_BODY_BYTES = 262144;
const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

function errorResponse(
  status: number,
  error: ApiErrorPayload
): NextResponse<ApiResponse<never>> {
  return NextResponse.json(
    { ok: false, error },
    {
      status,
      headers: NO_STORE_HEADERS,
    }
  );
}

function handleStorageFailure(error: unknown): NextResponse<ApiResponse<never>> {
  if (error instanceof PortfolioStorageError) {
    const status = error.code === "STORAGE_READ_ONLY" ? 503 : 500;
    return errorResponse(status, {
      code: error.code,
      message: error.message,
    });
  }

  console.error("[api/admin/portfolio] Unexpected error:", error);
  return errorResponse(500, {
    code: "INTERNAL_ERROR",
    message: "An unexpected error occurred.",
  });
}

export async function GET(): Promise<NextResponse> {
  const session = await getAdminSession();
  if (!session) {
    return errorResponse(401, {
      code: "UNAUTHORIZED",
      message: "Admin authentication is required.",
    });
  }

  try {
    const data = await readPortfolioContentWithMeta();
    const body: ApiResponse<PortfolioContentResponse> = { ok: true, data };
    return NextResponse.json(body, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch (error) {
    return handleStorageFailure(error);
  }
}

export async function PUT(request: Request): Promise<NextResponse> {
  if (!verifySameOrigin(request)) {
    return errorResponse(403, {
      code: "ORIGIN_MISMATCH",
      message: "Cross-origin requests are not allowed.",
    });
  }

  const session = await getAdminSession();
  if (!session) {
    return errorResponse(401, {
      code: "UNAUTHORIZED",
      message: "Admin authentication is required.",
    });
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader !== null) {
    const declaredLength = Number(contentLengthHeader);
    if (
      Number.isFinite(declaredLength) &&
      declaredLength > MAX_PORTFOLIO_BODY_BYTES
    ) {
      return errorResponse(413, {
        code: "PAYLOAD_TOO_LARGE",
        message: "Portfolio payload exceeds maximum allowed size (256 KiB).",
      });
    }
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return errorResponse(400, {
      code: "BAD_REQUEST",
      message: "Unable to read request body.",
    });
  }

  if (Buffer.byteLength(rawBody, "utf8") > MAX_PORTFOLIO_BODY_BYTES) {
    return errorResponse(413, {
      code: "PAYLOAD_TOO_LARGE",
      message: "Portfolio payload exceeds maximum allowed size (256 KiB).",
    });
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBody) as unknown;
  } catch {
    return errorResponse(400, {
      code: "BAD_REQUEST",
      message: "Request body must be valid JSON.",
    });
  }

  const validation = validatePortfolioContent(parsedBody);
  if (!validation.ok) {
    return errorResponse(400, {
      code: "VALIDATION_ERROR",
      message: validation.message,
      fieldErrors: validation.fieldErrors,
    });
  }

  try {
    const saved = await writePortfolioContent(validation.data);
    revalidateTag(PORTFOLIO_CACHE_TAG);
    revalidatePath("/");

    const body: ApiResponse<PortfolioContentResponse> = {
      ok: true,
      data: saved,
    };
    return NextResponse.json(body, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch (error) {
    return handleStorageFailure(error);
  }
}

export async function DELETE(request: Request): Promise<NextResponse> {
  if (!verifySameOrigin(request)) {
    return errorResponse(403, {
      code: "ORIGIN_MISMATCH",
      message: "Cross-origin requests are not allowed.",
    });
  }

  const session = await getAdminSession();
  if (!session) {
    return errorResponse(401, {
      code: "UNAUTHORIZED",
      message: "Admin authentication is required.",
    });
  }

  try {
    const reset = await resetPortfolioContent();
    revalidateTag(PORTFOLIO_CACHE_TAG);
    revalidatePath("/");

    const body: ApiResponse<PortfolioContentResponse> = {
      ok: true,
      data: reset,
    };
    return NextResponse.json(body, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch (error) {
    return handleStorageFailure(error);
  }
}
