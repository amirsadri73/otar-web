import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Browser-side API calls go through the same-origin proxy in
  // src/app/api/otar/[...path]/route.ts — the Otar API's CORS policy
  // allows ONLY https://otarapp.ir as Origin, so direct browser calls
  // from localhost (or any other domain) are blocked by the browser even
  // though the API answers 200. See the route handler for details.
};

export default nextConfig;
