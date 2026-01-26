import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface InvoiceEmailRequest {
  email: string;
  userName?: string;
  invoice: {
    id: string;
    date: string;
    amount: string;
    status: string;
    description: string;
    paymentMethod: string;
  };
}

const generateInvoiceEmailHTML = (invoice: InvoiceEmailRequest["invoice"], userName: string): string => {
  const amountNum = parseFloat(invoice.amount.replace('$', ''));
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f4f4f5;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f5; padding: 40px 20px;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
              <!-- Header -->
              <tr>
                <td style="background: linear-gradient(135deg, #1e3a5f 0%, #2d4a6f 100%); padding: 32px; text-align: center;">
                  <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700;">
                    Real<span style="color: #e86c3d;">Tora</span> AI
                  </h1>
                  <p style="margin: 8px 0 0; color: #94a3b8; font-size: 14px;">Invoice Receipt</p>
                </td>
              </tr>
              
              <!-- Content -->
              <tr>
                <td style="padding: 40px 32px;">
                  <p style="margin: 0 0 24px; color: #374151; font-size: 16px; line-height: 1.6;">
                    Hi ${userName},
                  </p>
                  <p style="margin: 0 0 32px; color: #6b7280; font-size: 14px; line-height: 1.6;">
                    Here's your invoice for your RealTora AI subscription. Thank you for being a valued customer!
                  </p>
                  
                  <!-- Invoice Card -->
                  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0;">
                    <tr>
                      <td style="padding: 24px;">
                        <table width="100%" cellpadding="0" cellspacing="0">
                          <tr>
                            <td>
                              <p style="margin: 0 0 4px; color: #94a3b8; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;">Invoice Number</p>
                              <p style="margin: 0; color: #1e3a5f; font-size: 18px; font-weight: 600;">${invoice.id}</p>
                            </td>
                            <td style="text-align: right;">
                              <span style="display: inline-block; padding: 4px 12px; background-color: ${invoice.status === 'paid' ? '#d1fae5' : '#fef3c7'}; color: ${invoice.status === 'paid' ? '#065f46' : '#92400e'}; font-size: 12px; font-weight: 600; text-transform: uppercase; border-radius: 20px;">
                                ${invoice.status}
                              </span>
                            </td>
                          </tr>
                        </table>
                        
                        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;">
                        
                        <table width="100%" cellpadding="0" cellspacing="0">
                          <tr>
                            <td style="padding: 8px 0;">
                              <span style="color: #6b7280; font-size: 14px;">Date</span>
                            </td>
                            <td style="text-align: right; padding: 8px 0;">
                              <span style="color: #374151; font-size: 14px; font-weight: 500;">${invoice.date}</span>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding: 8px 0;">
                              <span style="color: #6b7280; font-size: 14px;">Description</span>
                            </td>
                            <td style="text-align: right; padding: 8px 0;">
                              <span style="color: #374151; font-size: 14px; font-weight: 500;">${invoice.description}</span>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding: 8px 0;">
                              <span style="color: #6b7280; font-size: 14px;">Payment Method</span>
                            </td>
                            <td style="text-align: right; padding: 8px 0;">
                              <span style="color: #374151; font-size: 14px; font-weight: 500;">${invoice.paymentMethod}</span>
                            </td>
                          </tr>
                        </table>
                        
                        <hr style="border: none; border-top: 2px solid #1e3a5f; margin: 20px 0;">
                        
                        <table width="100%" cellpadding="0" cellspacing="0">
                          <tr>
                            <td>
                              <span style="color: #1e3a5f; font-size: 18px; font-weight: 700;">Total</span>
                            </td>
                            <td style="text-align: right;">
                              <span style="color: #1e3a5f; font-size: 24px; font-weight: 700;">${invoice.amount}</span>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                  
                  <p style="margin: 32px 0 0; color: #6b7280; font-size: 14px; line-height: 1.6; text-align: center;">
                    Questions about your invoice? <a href="mailto:support@realtora.ai" style="color: #e86c3d; text-decoration: none;">Contact our support team</a>
                  </p>
                </td>
              </tr>
              
              <!-- Footer -->
              <tr>
                <td style="background-color: #f8fafc; padding: 24px 32px; text-align: center; border-top: 1px solid #e2e8f0;">
                  <p style="margin: 0 0 8px; color: #6b7280; font-size: 12px;">
                    © ${new Date().getFullYear()} RealTora AI. All rights reserved.
                  </p>
                  <p style="margin: 0; color: #94a3b8; font-size: 12px;">
                    This email was sent to you because you requested an invoice copy.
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
};

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, userName, invoice }: InvoiceEmailRequest = await req.json();

    console.log(`Sending invoice ${invoice.id} to ${email}`);

    if (!email || !invoice) {
      throw new Error("Email and invoice data are required");
    }

    const displayName = userName || "Valued Customer";
    const html = generateInvoiceEmailHTML(invoice, displayName);

    const emailResponse = await resend.emails.send({
      from: "RealTora AI <onboarding@resend.dev>",
      to: [email],
      subject: `Your RealTora AI Invoice - ${invoice.id}`,
      html,
    });

    console.log("Invoice email sent successfully:", emailResponse);

    return new Response(JSON.stringify({ success: true, ...emailResponse }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error sending invoice email:", error);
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
