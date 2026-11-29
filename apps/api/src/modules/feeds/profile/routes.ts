import type { Elysia } from "elysia";
import { t } from "elysia";
import { runEffect } from "@shared/http/effect/bridge";
import { v1EffectContext } from "@shared/http/v1/context";
import { uuidParam } from "@shared/http/v1/params";
import * as dto from "../schemas";
import type { FeedsRuntime } from "../runtime";
import { requestFeedProfileRefresh } from "./operations";
import { getFeedProfile } from "./queries";

export function registerFeedProfileRoutes(app: Elysia, runtime: FeedsRuntime) {
  return app
    .get(
      "/feeds/:feedId/profile",
      (context) => {
        // Read-only: a missing profile returns status "pending"; it never enriches inline.
        const { params, request, requestId, userId } = v1EffectContext(context);
        return runEffect({ runtime, request, requestId, userId }, getFeedProfile(params.feedId));
      },
      {
        params: t.Object({ feedId: uuidParam }),
        response: {
          200: dto.feedProfileResponse,
        },
      },
    )
    .post(
      "/feeds/:feedId/profile/refresh",
      async (context) => {
        const { params, request, requestId, set, userId } = v1EffectContext(context);
        const accepted = await runEffect(
          { runtime, request, requestId, userId },
          requestFeedProfileRefresh(userId, request.headers, params.feedId),
        );
        set.status = 202;
        return accepted;
      },
      {
        params: t.Object({ feedId: uuidParam }),
        response: {
          202: dto.messageResponse,
        },
      },
    );
}
