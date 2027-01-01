import { product } from "@config";
import { api, download } from "@/server/api";
import { exportWorkspace } from "@/server/export";
import { arizonaDay } from "@/site/day";

export const GET = api(({ ws }) => {
  ws.record("workspace.exported");
  return download(exportWorkspace(ws.id), `${product.slug}-export-${arizonaDay(new Date())}.zip`, "application/zip");
}, { owner: true, always: true });
