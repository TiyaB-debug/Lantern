import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isProgressKey } from "@/lib/progress-keys";

export const dynamic = "force-dynamic";

function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}

export async function GET() {
  try {
    const client = await createClient();

    const {
      data: { user },
      error: authError,
    } = await client.auth.getUser();

    if (
      !user &&
      (!authError ||
        authError.name === "AuthSessionMissingError" ||
        authError.code === "session_not_found")
    ) {
      return json({ user: null }, 401);
    }

    if (authError || !user) {
      return json(
        {
          message:
            "Your session could not be checked. Try signing in again.",
        },
        503,
      );
    }

    const account = {
      id: user.id,
      email: user.email,
    };

    const { data, error } = await client
      .from("lantern_progress")
      .select("key,value,version")
      .eq("user_id", user.id);

    if (error) {
      return json(
        {
          user: account,
          rows: null,
          message:
            "Account saving is unavailable. Your changes stay on this device until you retry.",
        },
        503,
      );
    }

    return json({
      user: account,
      rows: data,
    });
  } catch {
    return json(
      {
        message:
          "Account progress could not be loaded. Try again.",
      },
      503,
    );
  }
}

export async function POST(request: Request) {
  try {
    const ownOrigin = new URL(request.url);
    ownOrigin.host =
      request.headers.get("host") || ownOrigin.host;

    if (request.headers.get("origin") !== ownOrigin.origin) {
      return json(
        {
          message:
            "Open Lantern in this browser to save changes.",
        },
        403,
      );
    }

    const raw = await request.text();

    if (new TextEncoder().encode(raw).length > 100000) {
      return json({ message: "This item is too large." }, 413);
    }

    const item = JSON.parse(raw);

    if (
      !item ||
      typeof item.accountId !== "string" ||
      typeof item.key !== "string" ||
      !isProgressKey(item.key) ||
      (item.value !== null && typeof item.value !== "string") ||
      (typeof item.value === "string" &&
        new TextEncoder().encode(item.value).length > 65536) ||
      !Number.isSafeInteger(item.version) ||
      item.version < 0
    ) {
      return json(
        {
          message:
            "This progress item could not be saved.",
        },
        400,
      );
    }

    const client = await createClient();

    const {
      data: { user },
      error: authError,
    } = await client.auth.getUser();

    if (authError || !user) {
      return json(
        {
          message:
            "Sign in again to save this device’s changes.",
        },
        401,
      );
    }

    if (item.accountId !== user.id) {
      return json(
        {
          message:
            "The signed-in account changed. Reload before saving.",
        },
        403,
      );
    }

    const { data, error } = await client.rpc(
      "save_lantern_progress",
      {
        p_key: item.key,
        p_value: item.value,
        p_expected_version: item.version,
      },
    );

    if (error?.code === "40001") {
      const { data: current, error: readError } = await client
        .from("lantern_progress")
        .select("key,value,version")
        .eq("user_id", user.id)
        .eq("key", item.key)
        .maybeSingle();

      if (readError || !current) {
        return json(
          {
            message:
              "Reload account progress before retrying.",
          },
          503,
        );
      }

      return json({ current }, 409);
    }

    if (error || !data?.[0]) {
      return json(
        {
          message:
            "Your changes are on this device. Account saving failed; retry when connected.",
        },
        503,
      );
    }

    const saved = data[0];

    return json({
      saved: {
        key: saved.key,
        value: saved.value,
        version: saved.version,
      },
    });
  } catch {
    return json(
      {
        message:
          "The progress request could not be saved. Try again.",
      },
      400,
    );
  }
}