import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    // Get the user from the authorization header
    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    
    if (userError || !userData.user) {
      throw new Error("User not authenticated");
    }

    const { tier, billingInterval, includeTrial } = await req.json();
    
    if (!tier || !["pro", "agency"].includes(tier)) {
      throw new Error("Invalid tier specified");
    }

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
      apiVersion: "2023-10-16",
    });

    // Check if customer already exists
    const customers = await stripe.customers.list({
      email: userData.user.email,
      limit: 1,
    });

    let customerId: string;
    if (customers.data.length > 0) {
      customerId = customers.data[0].id;
    } else {
      const customer = await stripe.customers.create({
        email: userData.user.email,
        metadata: {
          user_id: userData.user.id,
        },
      });
      customerId = customer.id;
    }

    // Define pricing (in cents)
    const pricing = {
      pro: {
        monthly: 3999, // $39.99/month
        yearly: 35988, // $359.88/year ($29.99/month)
      },
      agency: {
        monthly: 36000, // $360/month
        yearly: 384000, // $3,840/year ($320/month)
      },
    };

    const isYearly = billingInterval === "yearly";
    const priceAmount = pricing[tier as keyof typeof pricing][isYearly ? "yearly" : "monthly"];
    const interval = isYearly ? "year" : "month";

    // Create or retrieve product with clean branding
    const productName = tier === "pro" ? "Realtora Pro" : "Realtora Agency";
    const productDescription = tier === "pro" 
      ? "AI-powered content creation for real estate professionals"
      : "Team plan for agencies with up to 10 members";
    
    let product: Stripe.Product | undefined;
    const products = await stripe.products.list({ limit: 100 });
    product = products.data.find((p: Stripe.Product) => p.name === productName && p.active);
    
    if (!product) {
      product = await stripe.products.create({
        name: productName,
        description: productDescription,
      });
    }

    // Create price for this checkout
    const price = await stripe.prices.create({
      product: product.id,
      unit_amount: priceAmount,
      currency: "usd",
      recurring: {
        interval: interval,
      },
    });

    // Get the origin for redirect URLs
    const origin = req.headers.get("origin") || "https://realtoraai.lovable.app";

    // Determine if we should include a trial period
    // Only Pro tier gets trial, and only if explicitly requested
    const shouldIncludeTrial = includeTrial === true && tier === "pro";

    console.log(`Creating checkout session: tier=${tier}, interval=${billingInterval}, includeTrial=${shouldIncludeTrial}`);

    // Build custom submit message
    const getSubmitMessage = () => {
      if (shouldIncludeTrial) {
        return "Start your 7-day free trial. You won't be charged today — billing starts after the trial ends. Cancel anytime.";
      }
      if (tier === "pro") {
        return isYearly 
          ? "Subscribe to Realtora Pro — billed annually. Cancel anytime."
          : "Subscribe to Realtora Pro — billed monthly. Cancel anytime.";
      }
      return isYearly
        ? "Subscribe to Realtora Agency — billed annually. Cancel anytime."
        : "Subscribe to Realtora Agency — billed monthly. Cancel anytime.";
    };

    // Create checkout session with optional trial
    const sessionConfig: Stripe.Checkout.SessionCreateParams = {
      customer: customerId,
      line_items: [
        {
          price: price.id,
          quantity: 1,
        },
      ],
      mode: "subscription",
      success_url: `${origin}/dashboard/settings?tab=billing&success=true`,
      cancel_url: `${origin}/dashboard/settings?tab=billing&canceled=true`,
      metadata: {
        user_id: userData.user.id,
        tier: tier,
        billing_interval: billingInterval,
        has_trial: shouldIncludeTrial ? "true" : "false",
      },
      subscription_data: {
        metadata: {
          user_id: userData.user.id,
          tier: tier,
        },
        // Add 7-day trial if requested
        ...(shouldIncludeTrial && { trial_period_days: 7 }),
      },
      // Clean custom text for all flows
      custom_text: {
        submit: {
          message: getSubmitMessage(),
        },
      },
      // Require payment method even for trial
      payment_method_collection: "always",
      // Clean billing address collection
      billing_address_collection: "auto",
    };

    const session = await stripe.checkout.sessions.create(sessionConfig);

    console.log(`Checkout session created: ${session.id}, trial: ${shouldIncludeTrial}`);

    return new Response(
      JSON.stringify({ url: session.url }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error: unknown) {
    console.error("Error creating checkout session:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
