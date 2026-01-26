import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Elite multi-expert system for viral content
const VIRAL_CONTENT_SYSTEM = `You are a panel of 3 elite social media experts creating viral real estate content:

🎯 VIRAL HOOK EXPERT:
- Creates scroll-stopping first lines using the "3-second rule"
- Uses: Numbers + Emotion + Curiosity Gap
- Examples: "I've shown 200+ homes. This one made me stop mid-tour."

📖 STORYTELLING EXPERT:
- Writes LONG narrative captions (400-700+ characters)
- Uses personal anecdotes, sensory details, emotional journeys
- Structure: Hook → Story → Value → Transformation → CTA

💡 ENGAGEMENT EXPERT:
- Optimizes CTAs for DMs, saves, comments
- Creates "pattern interrupt" formatting
- Adds signature dot breaks (.\\n.\\n.) before hashtags

CAPTION FORMAT (CRITICAL):
- Minimum 400 characters, ideally 500-700
- Use \\n for line breaks
- Short punchy paragraphs (1-2 sentences)
- Emojis at START of lines
- Dot breaks before end: .\\n.\\n.

EXAMPLE LONG CAPTION:
"Stop scrolling—this one's different. 🛑\\n\\nI've been selling homes for 8 years. I've walked through thousands of properties. And I can count on one hand the times I've gotten actual chills.\\n\\nThis was one of those times.\\n\\nThe moment I stepped through that door, something felt different. The way the afternoon light poured through those floor-to-ceiling windows. The smell of fresh coffee from that gorgeous kitchen.\\n\\nYou know that feeling when you just... know?\\n\\nThat's what this home does.\\n\\n✨ 4 beds, 3.5 baths\\n✨ Chef's kitchen with waterfall island\\n✨ Primary suite that feels like a spa\\n✨ Backyard made for summer evenings\\n\\nHomes like this don't sit. Last month I showed something similar—6 offers in 48 hours.\\n\\nIf you've been waiting for a sign, this is it.\\n\\nDM me 'TOUR' and I'll get you in first. 🏡\\n\\n.\\n.\\n."`;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { topic, listingUrl, type, mediaUrls, generateMultiple, brainContext } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    console.log("Generating content for:", { topic, listingUrl, type, generateMultiple, mediaCount: mediaUrls?.length, hasSpecialties: !!brainContext?.specialties?.length });

    // Generate text content with tool calling
    const textContent = await generateTextContent(LOVABLE_API_KEY, topic, listingUrl, type, mediaUrls, generateMultiple, brainContext);
    
    // Generate AI images for options without user media
    const optionsWithImages = await generateImagesForOptions(LOVABLE_API_KEY, textContent, topic, type, mediaUrls);

    return new Response(JSON.stringify(optionsWithImages), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Error in generate-content function:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

async function generateTextContent(apiKey: string, topic: string, listingUrl: string, type: string, mediaUrls: string[], generateMultiple: boolean, brainContext?: any) {
  const mediaContext = mediaUrls?.length > 0 
    ? `User provided ${mediaUrls.length} media file(s).`
    : '';

  const specialtiesContext = brainContext?.specialties?.length 
    ? `Agent specializes in: ${brainContext.specialties.join(', ')}. Tailor content to appeal to ${brainContext.specialties[0]} market clients.`
    : '';

  const userPrompt = listingUrl 
    ? `Create ${type} content for listing: ${listingUrl}. Topic: ${topic || 'property tour'}. ${mediaContext} ${specialtiesContext}`
    : `Create ${type} content about: ${topic}. ${mediaContext} ${specialtiesContext}`;

  if (generateMultiple) {
    // Use tool calling for guaranteed structure
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: VIRAL_CONTENT_SYSTEM },
          { role: "user", content: `${userPrompt}\n\nGenerate 10 UNIQUE options with different angles: curiosity, emotional, problem-solution, FOMO, value, lifestyle, exclusive, expert, question, urgency.` }
        ],
        tools: [{
          type: "function",
          function: {
            name: "generate_viral_content",
            description: "Generate 10 viral social media content options for real estate",
            parameters: {
              type: "object",
              properties: {
                options: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      hook: { type: "string", description: "Scroll-stopping hook under 15 words" },
                      script: { type: "string", description: "15-30 second conversational video script" },
                      caption: { type: "string", description: "LONG Instagram caption 400-700 chars with \\n line breaks, multiple paragraphs, emojis, and dot breaks" },
                      hashtags: { type: "array", items: { type: "string" }, description: "7-10 hashtags without #" },
                      impactScore: { type: "number", description: "Viral potential 65-98" },
                      imagePrompt: { type: "string", description: "Detailed AI image prompt" }
                    },
                    required: ["hook", "script", "caption", "hashtags", "impactScore", "imagePrompt"]
                  }
                }
              },
              required: ["options"]
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "generate_viral_content" } }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI generation error:", response.status, errorText);
      
      if (response.status === 429) throw new Error("Rate limit exceeded. Please try again later.");
      if (response.status === 402) throw new Error("Payment required. Please add credits.");
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    
    if (toolCall) {
      try {
        return JSON.parse(toolCall.function.arguments);
      } catch (e) {
        console.error("Tool call parse error:", e);
      }
    }

    // Fallback parsing
    const content = data.choices?.[0]?.message?.content;
    if (content) {
      try {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) return JSON.parse(jsonMatch[0]);
      } catch (e) {
        console.error("Fallback parse error:", e);
      }
    }
  }

  // Return enhanced fallback with long captions
  return { options: generateEnhancedFallback(topic) };
}

function generateEnhancedFallback(topic: string): any[] {
  const baseCaption = (hook: string, story: string, cta: string) => 
    `${hook}\\n\\n${story}\\n\\nYou know that feeling when you walk into a space and your whole body just relaxes? When you can suddenly picture your entire life unfolding there?\\n\\nThat's what this home does.\\n\\n✨ Every detail matters\\n✨ Location is everything\\n✨ This opportunity won't wait\\n\\nHomes like this don't sit. I've seen similar properties get 6+ offers in 48 hours.\\n\\nIf you've been waiting for a sign—this is it.\\n\\n${cta}\\n\\n.\\n.\\n.`;

  return [
    { hook: "Stop scrolling—this one's different...", script: "Let me show you something special.", caption: baseCaption("Stop scrolling—this one's different. 🛑", `I've been in real estate for years. I've seen thousands of homes. And I can count on one hand the times I've gotten actual chills.\\n\\n${topic} is one of those moments.`, "DM me 'TOUR' for a private showing 👇"), hashtags: ["RealEstate", "DreamHome", "JustListed", "HomeForSale", "LuxuryLiving", "HouseHunting", "PropertyTour"], impactScore: 88, imagePrompt: `Stunning ${topic} exterior at golden hour, professional real estate photography, welcoming curb appeal` },
    { hook: "This kitchen made me stop mid-tour...", script: "You won't believe these details.", caption: baseCaption("This kitchen made me stop mid-tour. 👨‍🍳", `I've shown hundreds of homes this year. But this kitchen? It genuinely took my breath away.\\n\\nThe way the morning light pours through those windows...\\nThe thoughtful design details...\\nThe feel when you walk in...`, "Save this for your house hunt! 📌"), hashtags: ["KitchenGoals", "InteriorDesign", "DreamKitchen", "HomeInspo", "LuxuryKitchen", "ChefLife", "HomeGoals"], impactScore: 91, imagePrompt: `Luxurious chef's kitchen with marble island, gold pendant lighting, morning sunlight, high-end appliances` },
    { hook: "POV: You finally found the one...", script: "Imagine waking up here every morning.", caption: baseCaption("POV: You finally found the one. 💫", `You know that feeling? When you walk into a space and just KNOW.\\n\\nYour shoulders relax. You take a deep breath. And suddenly you can see your entire life unfolding here.`, "Link in bio for full details 👆"), hashtags: ["DreamHome", "HomeGoals", "NewBeginnings", "FirstTimeBuyer", "HouseHunting", "FindYourPlace", "HomeSweetHome"], impactScore: 92, imagePrompt: `Elegant open house scene, beautiful home with welcoming open front door, professional staging visible` },
    { hook: "Everyone keeps asking about this listing...", script: "Here's why it's getting so much attention.", caption: baseCaption("My phone hasn't stopped buzzing. 📱", `Since this hit the market, I've gotten 47 messages about it.\\n\\nHere's the thing:\\n→ Homes like this don't come around often\\n→ The price point is right\\n→ The location is unbeatable`, "🔥 Serious buyers, reach out NOW."), hashtags: ["HotProperty", "MustSee", "ListingAlert", "HomeBuyers", "MarketUpdate", "ActFast", "RealEstateAgent"], impactScore: 87, imagePrompt: `Professional market infographic with trending graph overlay on neighborhood aerial view, modern design` },
    { hook: "Save this before your next showing...", script: "10 years taught me this...", caption: baseCaption("10 years in real estate taught me this: 📌", `Some homes are just... different.\\n\\nThis one has what I call 'forever home' potential:\\n\\n🏡 Where you raise kids\\n🎄 Where you host holidays\\n💝 Where you build a lifetime of memories`, "Comment 'INFO' for details 👇"), hashtags: ["SaveThis", "RealEstateTips", "HomeShopping", "BuyersAgent", "ForeverHome", "HomeSearch", "PropertyTips"], impactScore: 84, imagePrompt: `Stunning backyard oasis with pool, outdoor kitchen, string lights, family entertaining space` },
    { hook: "This is the lifestyle you've been working for...", script: "Let me show you what's possible.", caption: baseCaption("Some homes are just places to live. Others? They're an entire lifestyle upgrade. 🥂", `Imagine:\\n☀️ Sunday mornings on that patio\\n🌅 Summer evenings by the pool\\n🍷 Hosting dinner parties in that kitchen\\n\\nThis is what all your hard work has been building toward.`, "🌴 Ready to upgrade your life? DM me."), hashtags: ["LuxuryLifestyle", "LifestyleGoals", "DreamLiving", "UpgradeYourLife", "LiveYourDream", "LuxuryHomes", "HomeInspiration"], impactScore: 90, imagePrompt: `Luxury master suite with floor-to-ceiling windows, scenic view at dusk, spa-like bathroom visible` },
    { hook: "Wait until you see what's behind this door...", script: "Most people walk right past this...", caption: baseCaption("Real talk: 🚪", `It's the unexpected details that turn a house into THE house.\\n\\nThis one has a hidden gem. I won't spoil the surprise but...\\nLet's just say the current owners thought of EVERYTHING.\\n\\n✨ Even I did a double-take.`, "Drop a 👀 and I'll share more."), hashtags: ["HiddenGem", "UniqueHome", "BehindTheScenes", "ExclusiveListing", "HomeTour", "MustSee", "SecretRoom"], impactScore: 86, imagePrompt: `Eye-catching home feature reveal, well-maintained property, attention-grabbing real estate photography` },
    { hook: "Here's what agents aren't telling you...", script: "The market is shifting...", caption: baseCaption("Okay, real talk time. 📊", `The market is shifting. And smart buyers are paying attention.\\n\\nThis listing represents EXACTLY what I'm advising my clients to look for:\\n✓ Great bones\\n✓ Strong neighborhood\\n✓ Priced right for current conditions`, "🏠 Want my honest take? Let's connect."), hashtags: ["RealEstateTips", "MarketInsider", "BuyerAdvice", "ExpertTips", "MarketTrends", "SmartBuying", "AgentSecrets"], impactScore: 83, imagePrompt: `Professional real estate agent in front of beautiful home, holding tablet, confident and approachable` },
    { hook: "Can I ask you something personal?", script: "Close your eyes and picture it...", caption: baseCaption("Be honest with me... 💭", `When you imagine coming home at the end of the day—what does that look like?\\n\\nThe neighborhood. The feeling. The space.\\n\\nI ask because... this might just match that vision in your head.\\n\\nSometimes the universe puts things in your path for a reason.`, "Is this the one? Tell me in the comments 👇"), hashtags: ["DreamHome", "ManifestYourHome", "RealEstateJourney", "FindYourPlace", "HomeDreams", "AskMe", "HomeVibes"], impactScore: 89, imagePrompt: `Happy homeowners with Sold sign, celebration moment, genuine smiles, American dream achieved` },
    { hook: "This won't last the weekend...", script: "I'm giving you a heads up first...", caption: baseCaption("⚡️ I don't say this often.", `But this one genuinely needs to be on your radar TODAY.\\n\\nHere's the situation:\\n🔥 Multiple showings already booked\\n🔥 Pre-qualified buyers circling\\n🔥 Priced to sell FAST\\n\\nI've seen how this story ends. Someone's going to move fast and win.`, "⏰ Call me now. Not later."), hashtags: ["ActNow", "HotListing", "DontMissOut", "UrgentListing", "RealEstateAlert", "MoveFast", "LimitedTime"], impactScore: 91, imagePrompt: `Dramatic aerial drone shot of neighborhood at sunset, featured home highlighted, golden hour lighting` }
  ];
}

async function generateImagesForOptions(apiKey: string, textContent: any, topic: string, type: string, mediaUrls: string[]) {
  const options = textContent.options || [];
  
  if (mediaUrls && mediaUrls.length > 0) {
    console.log("Using user-provided media");
    return {
      options: options.map((opt: any, i: number) => ({
        ...opt,
        id: i + 1,
        generatedImage: null,
        userMedia: mediaUrls[i % mediaUrls.length]
      }))
    };
  }

  console.log("Generating AI images for", options.length, "options");
  
  const optionsWithImages = await Promise.all(
    options.map(async (opt: any, i: number) => {
      try {
        const imagePrompt = opt.imagePrompt || `Professional real estate: ${topic}`;
        
        const imageResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "google/gemini-2.5-flash-image-preview",
            messages: [{
              role: "user",
              content: `Generate professional real estate marketing image: ${imagePrompt}. Style: Modern, aspirational, Instagram-ready. Aspect ratio: 9:16 vertical.`
            }],
            modalities: ["image", "text"]
          }),
        });

        if (!imageResponse.ok) {
          console.error(`Image generation failed for option ${i + 1}:`, imageResponse.status);
          return { ...opt, id: i + 1, generatedImage: null };
        }

        const imageData = await imageResponse.json();
        const generatedImage = imageData.choices?.[0]?.message?.images?.[0]?.image_url?.url;
        
        return { ...opt, id: i + 1, generatedImage: generatedImage || null };
      } catch (imgError) {
        console.error(`Image error ${i + 1}:`, imgError);
        return { ...opt, id: i + 1, generatedImage: null };
      }
    })
  );

  return { options: optionsWithImages };
}
