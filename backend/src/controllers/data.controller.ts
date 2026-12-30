
import type { Request, Response } from "express";
import type { Config } from "../config/env.js";
import { forwardSupabase } from "../services/gateway.js";

const rpcNames = new Set([
  "get_questions",
  "get_thread",
  "prepare_question_review",
  "publish_reviewed_question",
  "post_answer",
  "toggle_vote",
  "toggle_me_too",
  "accept_answer",
  "get_matched_questions",
  "get_discover_questions",
  "find_similar_questions",
  "get_library_questions",
  "get_notifications",
  "mark_notification_read",
  "mark_all_notifications_read",
  "report_content",
  "get_admin_dashboard",
  "get_admin_reports",
  "admin_review_report",
]);

export function dataController(config: Config) {
  return (req: Request, res: Response) => {
    const path = req.path;

    const profile =
      path === "/profiles" &&
      ["GET", "HEAD", "POST", "PATCH"].includes(
        req.method
      );

    const rpc =
      req.method === "POST" &&
      path.startsWith("/rpc/") &&
      rpcNames.has(path.slice(5));

    if (!profile && !rpc) {
      return res.status(404).json({
        message: "Data endpoint not found",
      });
    }

    return forwardSupabase(
      req,
      res,
      config,
      "/rest/v1" + path
    );
  };
}
