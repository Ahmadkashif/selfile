import { takePractice } from "@/product/court-forms";
import { formsOf } from "@/product/jobs";
import { api } from "@/server/api";
export const POST = api(async ({ ws }) => { await takePractice(ws.id, ws.userId, ws.userName); ws.record("form.practice", "Practice forms"); return { forms: formsOf(ws.id) }; });
