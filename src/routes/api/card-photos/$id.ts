import { createFileRoute } from "@tanstack/react-router";
import { requireUserId, UnauthorizedError } from "@/lib/auth/verify.server";
import { getSql } from "@/lib/db";

export const Route = createFileRoute("/api/card-photos/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        try {
          const userId = await requireUserId();
          const id = String(params.id ?? "").slice(0, 80);
          if (!id) return new Response(null, { status: 404 });
          const sql = await getSql();
          const rows = await sql<{ user_id: string; jpeg: string }>`
            select user_id, jpeg from card_photos where id = ${id} and user_id = ${userId}
          `;
          const jpeg = rows.find((row) => row.user_id === userId)?.jpeg;
          if (!jpeg) return new Response(null, { status: 404 });
          const payload = jpeg.includes(",") ? jpeg.slice(jpeg.indexOf(",") + 1) : jpeg;
          const bytes = Buffer.from(payload, "base64");
          return new Response(bytes, {
            headers: {
              "content-type": "image/jpeg",
              "cache-control": "private, max-age=86400",
            },
          });
        } catch (error) {
          const status = error instanceof UnauthorizedError ? 401 : 404;
          return new Response(null, { status });
        }
      },
    },
  },
});
