import type { Request, Response } from "express";
import type { Config } from "../config/env.js";
import { forwardSupabase } from "../services/gateway.js";
const rpcNames = new Set([
 "get_questions","get_thread","prepare_question_review","publish_reviewed_question","post_answer","toggle_vote","toggle_me_too","accept_answer",
 "get_matched_questions","find_similar_questions","get_library_questions","get_notifications","mark_notification_read",
 "mark_all_notifications_read","report_content","get_admin_dashboard","get_admin_reports","admin_review_report",
 "save_seller_profile","get_my_seller_card","set_owner_helpful","get_my_outcomes","submit_outcome",
 "get_my_verification","get_admin_verifications","review_verification","get_admin_users","get_admin_content",
 "admin_set_content_visibility","admin_set_suspension","is_admin","get_playbook_sources","get_public_library",
 "set_answer_public_library_opt_in","set_public_library_opt_in","set_whatsapp_preference","get_whatsapp_preference"
]);
export function dataController(config: Config) {
  return (req: Request, res: Response) => {
    const path = req.path;
    const profile = path === "/profiles" && ["GET","HEAD"].includes(req.method);
    const rpc = req.method === "POST" && path.startsWith("/rpc/") && rpcNames.has(path.slice(5));
    if (!profile && !rpc) return res.status(404).json({ message: "Data endpoint not found" });
    return forwardSupabase(req,res,config,"/rest/v1" + path);
  };
}
