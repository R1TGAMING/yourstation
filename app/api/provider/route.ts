import { provider } from "@/lib/provider";
import { apiResponse } from "@/lib/api-response";

export const GET = () => apiResponse(200, "Berhasil mengambil daftar provider", provider);
