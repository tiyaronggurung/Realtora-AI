import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
  apiVersion: "2023-10-16",
});

const supabaseAdmin = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
);

serve(async (req) => {
  const signature = req.headers.get("stripe-signature");
  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  
  let event: Stripe.Event;
  
  try {
    const body = await req.text();
    
    // If webhook secret is configured, verify the signature
    if (webhookSecret && signature) {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } else {
      // For development/testing without webhook secret
      event = JSON.parse(body);
    }
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Unknown error";
    console.error("Webhook signature verification failed:", errorMessage);
    return new Response(JSON.stringify({ error: "Webhook signature verification failed" }), { status: 400 });
  }

  console.log("Received Stripe event:", event.type);

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.user_id;
        const tier = session.metadata?.tier as "pro" | "agency";
        const hasTrial = session.metadata?.has_trial === "true";
        
        if (userId && tier) {
          // Get subscription details to check for trial
          const subscriptionId = session.subscription as string;
          let trialEndsAt: string | null = null;
          let currentPeriodEndsAt: string | null = null;
          let status: "trialing" | "active" = "active";

          if (subscriptionId) {
            const subscription = await stripe.subscriptions.retrieve(subscriptionId);
            if (subscription.trial_end) {
              trialEndsAt = new Date(subscription.trial_end * 1000).toISOString();
              status = "trialing";
            }
            currentPeriodEndsAt = new Date(subscription.current_period_end * 1000).toISOString();
          }

          // Update subscription in database
          const { error } = await supabaseAdmin
            .from("user_subscriptions")
            .update({
              tier: tier,
              status: status,
              trial_ends_at: trialEndsAt,
              current_period_ends_at: currentPeriodEndsAt,
              updated_at: new Date().toISOString(),
            })
            .eq("user_id", userId);

          if (error) {
            console.error("Error updating subscription:", error);
            throw error;
          }

          // Log billing event
          const eventType = hasTrial ? "trial_started_with_card" : "subscription_created";
          const description = hasTrial 
            ? `Started 7-day ${tier} trial with payment method on file`
            : `Upgraded to ${tier} plan via Stripe`;

          await supabaseAdmin.from("billing_events").insert({
            user_id: userId,
            event_type: eventType,
            description: description,
            tier: tier,
            amount: hasTrial ? 0 : session.amount_total,
            currency: session.currency,
            status: "completed",
          });

          console.log(`Successfully ${hasTrial ? 'started trial for' : 'upgraded'} user ${userId} to ${tier}`);
        }
        break;
      }

      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.user_id;
        
        if (userId) {
          const status = subscription.status === "active" ? "active" : 
                        subscription.status === "canceled" ? "cancelled" : 
                        subscription.status;
          
          const { error } = await supabaseAdmin
            .from("user_subscriptions")
            .update({
              status: status,
              current_period_ends_at: new Date(subscription.current_period_end * 1000).toISOString(),
              updated_at: new Date().toISOString(),
            })
            .eq("user_id", userId);

          if (error) {
            console.error("Error updating subscription:", error);
          }
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.user_id;
        
        if (userId) {
          // Downgrade to free tier
          const { error } = await supabaseAdmin
            .from("user_subscriptions")
            .update({
              tier: "free",
              status: "free",
              current_period_ends_at: null,
              updated_at: new Date().toISOString(),
            })
            .eq("user_id", userId);

          if (error) {
            console.error("Error downgrading subscription:", error);
          }

          // Log billing event
          await supabaseAdmin.from("billing_events").insert({
            user_id: userId,
            event_type: "subscription_cancelled",
            description: "Subscription cancelled, downgraded to free tier",
            tier: "free",
            status: "completed",
          });
        }
        break;
      }

      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice;
        const subscriptionId = invoice.subscription as string;
        
        if (subscriptionId) {
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          const userId = subscription.metadata?.user_id;
          
          if (userId) {
            // Log successful payment
            await supabaseAdmin.from("billing_events").insert({
              user_id: userId,
              event_type: "payment_succeeded",
              description: "Subscription payment successful",
              amount: invoice.amount_paid,
              currency: invoice.currency,
              invoice_id: invoice.id,
              status: "completed",
            });
          }
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const subscriptionId = invoice.subscription as string;
        
        if (subscriptionId) {
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          const userId = subscription.metadata?.user_id;
          
          if (userId) {
            // Log failed payment
            await supabaseAdmin.from("billing_events").insert({
              user_id: userId,
              event_type: "payment_failed",
              description: "Subscription payment failed",
              amount: invoice.amount_due,
              currency: invoice.currency,
              invoice_id: invoice.id,
              status: "failed",
            });
          }
        }
        break;
      }
    }

    return new Response(JSON.stringify({ received: true }), { status: 200 });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error processing webhook:", errorMessage);
    return new Response(JSON.stringify({ error: errorMessage }), { status: 500 });
  }
});
