import { connection } from "next/server";
import { handleProviderApi } from "@/lib/provider-api";

type Context = {
  params: Promise<{ category: string; provider: string; path?: string[] }>;
};

function route(method: "GET" | "HEAD") {
  return async function handler(
    request: Request,
    context: Context,
  ): Promise<Response> {
    await connection();
    return handleProviderApi(method, request, context);
  };
}

export const GET = route("GET");
export const HEAD = route("HEAD");
