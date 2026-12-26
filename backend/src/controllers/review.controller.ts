import { z } from "zod";
import { createSupabaseServer } from "../services/supabase.js";
import { mask } from "./mask.controller.js";

const platformSchema = z.enum([
  "Meesho",
  "Amazon",
  "Flipkart",
  "Shopify",
  "Other",
  "Myntra",
  "Instagram",
  "Own Website",
]);

const topicSchema = z.enum([
  "Shipping",
  "Returns and RTO",
  "Payments",
  "GST and Tax",
  "Product Listing",
  "Marketing",
  "Account Issues",
  "Other",
]);

const schema = z.object({
  title: z.string().trim().min(5).max(150),

  description: z.string().trim().min(10).max(5000),

  // Multiple selections
  platforms: z.array(platformSchema).min(1).max(8).optional(),
  topics: z.array(topicSchema).min(1).max(8).optional(),

  // Backward compatibility
  platform: platformSchema.optional(),
  topic: topicSchema.optional(),

  identity: z
    .enum(["public", "anonymous"])
    .default("anonymous"),

  mode: z
    .enum(["open", "masked", "very_masked"])
    .default("masked"),
});

const maskedSchema = z.object({
  title: z.string().trim().min(5).max(150),
  description: z.string().trim().min(10).max(5000),
});

export async function reviewQuestion(request: Request) {
  try {
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return Response.json(
        { error: "Login required." },
        { status: 401 }
      );
    }

    const supabase = await createSupabaseServer(authorization);

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(
      authorization.slice(7)
    );

    if (authError || !user) {
      return Response.json(
        { error: "Login required." },
        { status: 401 }
      );
    }

    const parsed = schema.safeParse(
      await request.json().catch(() => null)
    );

    if (!parsed.success) {
      return Response.json(
        { error: "Complete all question fields." },
        { status: 400 }
      );
    }

    const input = parsed.data;

    const platforms = [
      ...new Set(
        input.platforms ??
          (input.platform ? [input.platform] : [])
      ),
    ];

    const topics = [
      ...new Set(
        input.topics ??
          (input.topic ? [input.topic] : [])
      ),
    ];

    if (!platforms.length || !topics.length) {
      return Response.json(
        {
          error: "Select at least one platform and topic.",
        },
        { status: 400 }
      );
    }

    let { title, description } = input;

    let aiApplied = false;

    // Existing Gemini privacy masking
    if (process.env.GEMINI_API_KEY) {
      const result = await mask(
        new Request("http://localhost/api/ai/mask", {
          method: "POST",

          headers: {
            authorization,
            "content-type": "application/json",
          },

          body: JSON.stringify({
            title,
            description,
            mode: input.mode,
          }),
        })
      );

      if (result.ok) {
        const masked = maskedSchema.safeParse(
          await result.json()
        );

        if (masked.success) {
          title = masked.data.title;
          description = masked.data.description;
          aiApplied = true;
        }
      }
    }

    // New multi-selection Supabase RPC
    const { data, error: reviewError } =
      await supabase.rpc("prepare_question_review", {
        p_title: title,
        p_description: description,
        p_platforms: platforms,
        p_topics: topics,
        p_identity: input.identity,
        p_privacy: input.mode,
      });

    if (reviewError) {
      return Response.json(
        { error: reviewError.message },
        { status: 400 }
      );
    }

    return Response.json({
      ...data,

      aiApplied,

      warning: aiApplied
        ? null
        : "Rule-based masking only. Carefully review names, supplier details, financial figures, and locations before approving.",
    });
  } catch {
    return Response.json(
      { error: "Unable to prepare privacy review." },
      { status: 502 }
    );
  }
}