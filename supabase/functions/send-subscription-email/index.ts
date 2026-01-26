import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface SubscriptionEmailRequest {
  email: string;
  name: string;
  action: "cancelled" | "paused";
  endDate?: string;
  pauseDuration?: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, name, action, endDate, pauseDuration }: SubscriptionEmailRequest = await req.json();

    console.log(`Sending ${action} email to:`, email);

    const reactivateUrl = `${req.headers.get("origin") || "https://realtora.ai"}/dashboard/settings`;

    let subject: string;
    let html: string;

    if (action === "cancelled") {
      subject = "We hate to see you go!";
      html = `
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
                    </td>
                  </tr>
                  <!-- Content -->
                  <tr>
                    <td style="padding: 40px 30px;">
                      <h2 style="color: #1f2937; margin: 0 0 24px 0; font-size: 26px; font-weight: 700;">We hate to see you go!</h2>
                      
                      <p style="color: #4b5563; font-size: 16px; line-height: 1.7; margin: 0 0 20px 0;">
                        Per your request, your subscription to <strong>RealTora AI Pro</strong> has been canceled and you'll no longer be charged. Your access will continue until the end of your current billing cycle.
                      </p>
                      
                      <div style="background-color: #f3f4f6; border-radius: 12px; padding: 20px; margin: 24px 0;">
                        <p style="color: #374151; margin: 0; font-size: 15px; font-weight: 600;">
                          📅 Your current billing cycle ends on:
                        </p>
                        <p style="color: #1e3a5f; margin: 8px 0 0 0; font-size: 18px; font-weight: 700;">
                          ${endDate || "the end of your billing period"} (UTC)
                        </p>
                      </div>
                      
                      <p style="color: #4b5563; font-size: 16px; line-height: 1.7; margin: 24px 0;">
                        If you change your mind and want to continue growing your real estate brand, you can re-subscribe anytime. All your content, templates, and progress will be saved and waiting for you.
                      </p>
                      
                      <div style="text-align: center; margin: 32px 0;">
                        <a href="${reactivateUrl}" style="display: inline-block; background: linear-gradient(135deg, #e86c3d 0%, #d45a2d 100%); color: #ffffff; padding: 16px 40px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">
                          Re-subscribe
                        </a>
                      </div>
                      
                      <p style="color: #6b7280; font-size: 14px; line-height: 1.6; margin: 24px 0 0 0;">
                        Questions or feedback? Simply reply to this email—we'd love to hear from you and learn how we can improve.
                      </p>
                    </td>
                  </tr>
                  <!-- Footer -->
                  <tr>
                    <td style="background-color: #f9fafb; padding: 24px 30px; text-align: center; border-top: 1px solid #e5e7eb;">
                      <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                        © ${new Date().getFullYear()} RealTora AI. All rights reserved.
                      </p>
                      <p style="color: #9ca3af; font-size: 12px; margin: 8px 0 0 0;">
                        <a href="${reactivateUrl}" style="color: #6b7280; text-decoration: underline;">Manage Subscription</a>
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `;
    } else {
      subject = "Your subscription is paused ⏸️";
      html = `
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
                  <!-- Content -->
                  <tr>
                    <td style="padding: 40px 30px;">
                      <h2 style="color: #1f2937; margin: 0 0 20px 0; font-size: 24px;">Hi ${name || "there"},</h2>
                      <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
                        Your subscription has been paused for ${pauseDuration || "1 month"}. Take all the time you need—we'll be right here when you're ready to come back!
                      </p>
                      <div style="background-color: #dbeafe; border-left: 4px solid #3b82f6; padding: 16px; border-radius: 8px; margin: 20px 0;">
                        <p style="color: #1e40af; margin: 0; font-size: 14px;">
                          <strong>What happens during pause:</strong><br>
                          • No charges during pause period<br>
                          • Your content and settings are saved<br>
                          • Subscription resumes automatically after pause
                        </p>
                      </div>
                      <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 20px 0;">
                        Want to come back sooner? You can resume your subscription anytime.
                      </p>
                      <div style="text-align: center; margin: 30px 0;">
                        <a href="${reactivateUrl}" style="display: inline-block; background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); color: #ffffff; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">
                          Resume Subscription
                        </a>
                      </div>
                      <p style="color: #6b7280; font-size: 14px; line-height: 1.6; margin: 20px 0 0 0;">
                        We'll send you a reminder before your subscription resumes.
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
                        <a href="${reactivateUrl}" style="color: #6b7280; text-decoration: underline;">Manage Subscription</a>
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `;
    }

    const emailResponse = await resend.emails.send({
      from: "RealTora AI <onboarding@resend.dev>",
      to: [email],
      subject,
      html,
    });

    console.log("Email sent successfully:", emailResponse);

    return new Response(JSON.stringify({ success: true, data: emailResponse }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error sending subscription email:", error);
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