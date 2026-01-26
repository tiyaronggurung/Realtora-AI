import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface TrialUser {
  user_id: string;
  email: string;
  trial_ends_at: string;
  tier: string;
}

const generateReminderEmail = (
  name: string,
  daysRemaining: number,
  upgradeUrl: string
): { subject: string; html: string } => {
  const urgencyColor = daysRemaining === 1 ? "#ef4444" : "#f59e0b";
  const urgencyText = daysRemaining === 1 ? "expires tomorrow" : "expires in 2 days";
  
  return {
    subject: daysRemaining === 1 
      ? "⚠️ Your trial expires tomorrow!" 
      : "⏰ Your trial expires in 2 days",
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f4f4f5;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #1e3a5f 0%, #2d5a87 100%); padding: 40px 30px; text-align: center;">
                    <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 700;">RealTora AI</h1>
                    <p style="color: #94a3b8; margin: 10px 0 0 0; font-size: 14px;">Your AI Content Partner</p>
                  </td>
                </tr>
                <!-- Urgency Banner -->
                <tr>
                  <td style="background-color: ${urgencyColor}; padding: 16px 30px; text-align: center;">
                    <p style="color: #ffffff; margin: 0; font-size: 16px; font-weight: 600;">
                      ⏳ Your trial ${urgencyText}!
                    </p>
                  </td>
                </tr>
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <h2 style="color: #1f2937; margin: 0 0 20px 0; font-size: 24px;">Hi ${name || "there"},</h2>
                    <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
                      ${daysRemaining === 1 
                        ? "This is your final reminder! Your RealTora AI trial expires tomorrow." 
                        : "Just a friendly heads up—your RealTora AI trial is ending soon."
                      }
                    </p>
                    <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
                      Don't lose access to:
                    </p>
                    <ul style="color: #4b5563; font-size: 15px; line-height: 1.8; margin: 0 0 20px 0; padding-left: 20px;">
                      <li>✨ Unlimited AI content creation</li>
                      <li>📱 All social media platforms</li>
                      <li>🎬 AI video generation</li>
                      <li>🚀 Power-Ups and advanced features</li>
                    </ul>
                    <div style="text-align: center; margin: 30px 0;">
                      <a href="${upgradeUrl}" style="display: inline-block; background: linear-gradient(135deg, #e86c3d 0%, #d45a2d 100%); color: #ffffff; padding: 16px 40px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 18px;">
                        Subscribe Now
                      </a>
                    </div>
                    <div style="background-color: #f0fdf4; border-left: 4px solid #22c55e; padding: 16px; border-radius: 8px; margin: 20px 0;">
                      <p style="color: #166534; margin: 0; font-size: 14px;">
                        <strong>Pro Agent:</strong> $39.99/month<br>
                        <strong>Agency:</strong> $360/month (for teams)
                      </p>
                    </div>
                    <p style="color: #6b7280; font-size: 14px; line-height: 1.6; margin: 20px 0 0 0;">
                      Questions? Reply to this email—we're here to help!
                    </p>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background-color: #f9fafb; padding: 24px 30px; text-align: center; border-top: 1px solid #e5e7eb;">
                    <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                      © 2024 RealTora AI. All rights reserved.
                    </p>
                    <p style="color: #9ca3af; font-size: 12px; margin: 8px 0 0 0;">
                      <a href="${upgradeUrl}" style="color: #6b7280; text-decoration: underline;">Manage Subscription</a>
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  };
};

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Use UTC consistently for timezone safety
    const now = new Date();
    const twoDaysFromNow = new Date(Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() + 2
    ));
    const oneDayFromNow = new Date(Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() + 1
    ));

    // Format dates for comparison (start and end of day in UTC)
    const formatDateRange = (date: Date) => {
      const startOfDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0, 0, 0));
      const endOfDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 23, 59, 59, 999));
      return { start: startOfDay.toISOString(), end: endOfDay.toISOString() };
    };

    const twoDayRange = formatDateRange(twoDaysFromNow);
    const oneDayRange = formatDateRange(oneDayFromNow);

    console.log("Checking for trial reminders...");
    console.log("2-day range:", twoDayRange);
    console.log("1-day range:", oneDayRange);

    // Find users with trials expiring in 2 days
    const { data: twoDayUsers, error: twoDayError } = await supabase
      .from("user_subscriptions")
      .select("user_id, trial_ends_at, tier")
      .eq("status", "trialing")
      .gte("trial_ends_at", twoDayRange.start)
      .lte("trial_ends_at", twoDayRange.end);

    if (twoDayError) {
      console.error("Error fetching 2-day users:", twoDayError);
    }

    // Find users with trials expiring in 1 day
    const { data: oneDayUsers, error: oneDayError } = await supabase
      .from("user_subscriptions")
      .select("user_id, trial_ends_at, tier")
      .eq("status", "trialing")
      .gte("trial_ends_at", oneDayRange.start)
      .lte("trial_ends_at", oneDayRange.end);

    if (oneDayError) {
      console.error("Error fetching 1-day users:", oneDayError);
    }

    const results = {
      twoDayReminders: 0,
      oneDayReminders: 0,
      errors: [] as string[],
    };

    const upgradeUrl = "https://realtoraai.lovable.app/dashboard/settings";

    // Process 2-day reminders
    for (const user of twoDayUsers || []) {
      // Check if reminder already sent
      const { data: existingReminder } = await supabase
        .from("trial_reminder_logs")
        .select("id")
        .eq("user_id", user.user_id)
        .eq("reminder_type", "2_day")
        .maybeSingle();

      if (existingReminder) {
        console.log(`2-day reminder already sent for user ${user.user_id}`);
        continue;
      }

      // Get user email from auth
      const { data: authUser, error: authError } = await supabase.auth.admin.getUserById(user.user_id);
      
      if (authError || !authUser?.user?.email) {
        console.error(`Could not get email for user ${user.user_id}:`, authError);
        results.errors.push(`Failed to get email for ${user.user_id}`);
        continue;
      }

      const email = authUser.user.email;
      const name = authUser.user.user_metadata?.display_name || authUser.user.user_metadata?.full_name || "";

      // Send email
      const { subject, html } = generateReminderEmail(name, 2, upgradeUrl);
      
      try {
        await resend.emails.send({
          from: "RealTora AI <onboarding@resend.dev>",
          to: [email],
          subject,
          html,
        });

        // Log the reminder
        await supabase.from("trial_reminder_logs").insert({
          user_id: user.user_id,
          reminder_type: "2_day",
          email,
        });

        results.twoDayReminders++;
        console.log(`Sent 2-day reminder to ${email}`);
      } catch (emailError: any) {
        console.error(`Failed to send 2-day reminder to ${email}:`, emailError);
        results.errors.push(`Failed to send email to ${email}: ${emailError.message}`);
      }
    }

    // Process 1-day reminders
    for (const user of oneDayUsers || []) {
      // Check if reminder already sent
      const { data: existingReminder } = await supabase
        .from("trial_reminder_logs")
        .select("id")
        .eq("user_id", user.user_id)
        .eq("reminder_type", "1_day")
        .maybeSingle();

      if (existingReminder) {
        console.log(`1-day reminder already sent for user ${user.user_id}`);
        continue;
      }

      // Get user email from auth
      const { data: authUser, error: authError } = await supabase.auth.admin.getUserById(user.user_id);
      
      if (authError || !authUser?.user?.email) {
        console.error(`Could not get email for user ${user.user_id}:`, authError);
        results.errors.push(`Failed to get email for ${user.user_id}`);
        continue;
      }

      const email = authUser.user.email;
      const name = authUser.user.user_metadata?.display_name || authUser.user.user_metadata?.full_name || "";

      // Send email
      const { subject, html } = generateReminderEmail(name, 1, upgradeUrl);
      
      try {
        await resend.emails.send({
          from: "RealTora AI <onboarding@resend.dev>",
          to: [email],
          subject,
          html,
        });

        // Log the reminder
        await supabase.from("trial_reminder_logs").insert({
          user_id: user.user_id,
          reminder_type: "1_day",
          email,
        });

        results.oneDayReminders++;
        console.log(`Sent 1-day reminder to ${email}`);
      } catch (emailError: any) {
        console.error(`Failed to send 1-day reminder to ${email}:`, emailError);
        results.errors.push(`Failed to send email to ${email}: ${emailError.message}`);
      }
    }

    console.log("Trial reminder results:", results);

    return new Response(JSON.stringify({ success: true, results }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error in trial reminder function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
