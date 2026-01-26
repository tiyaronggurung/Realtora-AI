import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Find and update all expired trials
    const { data: expiredTrials, error: fetchError } = await supabase
      .from("user_subscriptions")
      .select("id, user_id, tier, trial_ends_at")
      .eq("status", "trialing")
      .lt("trial_ends_at", new Date().toISOString());

    if (fetchError) {
      throw fetchError;
    }

    if (!expiredTrials || expiredTrials.length === 0) {
      console.log("No expired trials found");
      return new Response(
        JSON.stringify({ message: "No expired trials to process", count: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Found ${expiredTrials.length} expired trial(s)`);

    // Update all expired trials to 'expired' status
    const { error: updateError } = await supabase
      .from("user_subscriptions")
      .update({ 
        status: "expired",
        tier: "free",
        updated_at: new Date().toISOString()
      })
      .eq("status", "trialing")
      .lt("trial_ends_at", new Date().toISOString());

    if (updateError) {
      throw updateError;
    }

    // Log billing events for each expired trial
    for (const trial of expiredTrials) {
      await supabase.from("billing_events").insert({
        user_id: trial.user_id,
        event_type: "trial_expired",
        description: `${trial.tier} trial expired automatically`,
        tier: trial.tier,
        metadata: {
          trial_ends_at: trial.trial_ends_at,
          expired_at: new Date().toISOString(),
          automated: true
        }
      });
    }

    console.log(`Successfully expired ${expiredTrials.length} trial(s)`);

    return new Response(
      JSON.stringify({ 
        message: "Expired trials processed", 
        count: expiredTrials.length,
        user_ids: expiredTrials.map(t => t.user_id)
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error processing expired trials:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
