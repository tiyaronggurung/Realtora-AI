import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface FailedReelReport {
  generationId: string;
  reelId: string;
  error: string | null;
  presetId: string | null;
  createdAt: string;
  inputImageUrl: string | null;
  userEmail?: string;
  userName?: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const requestId = crypto.randomUUID().slice(0, 8);
  console.log(`[${requestId}] report-failed-reel: Request received`);

  try {
    // Validate auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      console.log(`[${requestId}] Missing or invalid auth header`);
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getUser(token);
    
    if (claimsError || !claimsData?.user) {
      console.log(`[${requestId}] Auth error:`, claimsError?.message);
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userId = claimsData.user.id;
    const userEmail = claimsData.user.email;
    console.log(`[${requestId}] User: ${userId}`);

    // Get report data
    const reportData: FailedReelReport = await req.json();
    console.log(`[${requestId}] Report data:`, JSON.stringify(reportData));

    // Get user profile for name
    const { data: profile } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("user_id", userId)
      .single();

    // Build email content
    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    if (!RESEND_API_KEY) {
      console.error(`[${requestId}] RESEND_API_KEY not configured`);
      return new Response(
        JSON.stringify({ error: "Email service not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const resend = new Resend(RESEND_API_KEY);

    const emailHtml = `
      <h2>🚨 Failed AI Reel Report</h2>
      
      <h3>User Details</h3>
      <ul>
        <li><strong>User ID:</strong> ${userId}</li>
        <li><strong>Email:</strong> ${userEmail || "N/A"}</li>
        <li><strong>Name:</strong> ${profile?.display_name || "N/A"}</li>
      </ul>

      <h3>Reel Details</h3>
      <ul>
        <li><strong>Reel ID:</strong> ${reportData.reelId}</li>
        <li><strong>Generation ID:</strong> ${reportData.generationId}</li>
        <li><strong>Preset ID:</strong> ${reportData.presetId || "None"}</li>
        <li><strong>Created At:</strong> ${reportData.createdAt}</li>
      </ul>

      <h3>Error</h3>
      <pre style="background: #f4f4f4; padding: 12px; border-radius: 6px; overflow-x: auto;">
${reportData.error || "No error message available"}
      </pre>

      ${reportData.inputImageUrl ? `
      <h3>Input Image</h3>
      <p><a href="${reportData.inputImageUrl}">View Input Image</a></p>
      ` : ""}

      <hr />
      <p style="color: #666; font-size: 12px;">
        This report was automatically generated from the AI Reels Queue.
        <br />Timestamp: ${new Date().toISOString()}
      </p>
    `;

    // Send email to support
    const { error: emailError } = await resend.emails.send({
      from: "Realtora AI <noreply@realtoraai.com>",
      to: ["support@realtoraai.com"], // Update with actual support email
      subject: `[AI Reel Failed] ${reportData.generationId?.slice(0, 8) || reportData.reelId.slice(0, 8)}`,
      html: emailHtml,
    });

    if (emailError) {
      console.error(`[${requestId}] Email send error:`, emailError);
      // Don't fail the request, just log it
    } else {
      console.log(`[${requestId}] Report email sent successfully`);
    }

    // Also log to analytics for tracking
    await supabase.from("analytics_events").insert({
      user_id: userId,
      event_name: "ai_reel_failure_reported",
      event_props: {
        reel_id: reportData.reelId,
        generation_id: reportData.generationId,
        error: reportData.error?.slice(0, 500),
        preset_id: reportData.presetId,
      },
    });

    return new Response(
      JSON.stringify({ success: true, message: "Report submitted successfully" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error(`[${requestId}] Unexpected error:`, error);
    return new Response(
      JSON.stringify({ error: "Failed to submit report" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
