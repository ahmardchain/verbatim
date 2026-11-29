import { serve } from "@hono/node-server";
import { app } from "./app.js";

const port = Number(process.env.PORT || 8080);
const hostname = process.env.HOST || "0.0.0.0";

serve({ fetch: app.fetch, port, hostname }, (info) => {
  console.log(`Verbatim listening on http://${info.address}:${info.port}`);
});
