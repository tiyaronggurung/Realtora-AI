-- Update brain_prompt_suggestions with rich 4-line prompts optimized for AI generation and user connection

UPDATE public.brain_prompt_suggestions SET prompt =
'🏠 Interest rates just dropped - here''s what smart buyers are doing RIGHT NOW

→ Calculate exactly how much more house you can afford today
→ Lock-in strategies that could save you thousands over 30 years
→ The hidden opportunity most buyers are missing this week'
WHERE label = 'Interest Rates' AND category = 'market';

UPDATE public.brain_prompt_suggestions SET prompt =
'📊 Your neighborhood just got a major market update - and the numbers are surprising

→ What homes are actually selling for vs asking price
→ The buyer demand shift happening right now
→ Should you buy, sell, or hold? Here''s the data'
WHERE label = 'Market Update' AND category = 'market';

UPDATE public.brain_prompt_suggestions SET prompt =
'🔥 JUST LISTED: This property won''t last the weekend - here''s why

→ The 3 features that make this home stand out from everything else
→ Perfect for [first-time buyers / growing families / investors]
→ Schedule your private showing before it''s gone'
WHERE label = 'New Listing' AND category = 'listing';

UPDATE public.brain_prompt_suggestions SET prompt =
'🎉 JUST SOLD above asking! Here''s the strategy that made it happen

→ The pricing approach that attracted 12 offers in 3 days
→ What we did differently in staging and marketing
→ Ready to get these results for YOUR home?'
WHERE label = 'Just Sold' AND category = 'listing';

UPDATE public.brain_prompt_suggestions SET prompt =
'💡 The #1 mistake first-time buyers make (and how to avoid it)

→ Why pre-approval is just the beginning, not the end
→ The hidden costs that catch 90% of buyers off guard
→ My proven checklist that''s helped 50+ families buy smarter'
WHERE label = 'Buyer Tips' AND category = 'tips';

UPDATE public.brain_prompt_suggestions SET prompt =
'🏡 Want to sell for TOP DOLLAR? Here''s what actually works in 2025

→ The 5 upgrades that return 300%+ on investment
→ Why timing your listing matters more than ever
→ Free home value analysis - DM me to get started'
WHERE label = 'Seller Tips' AND category = 'tips';

UPDATE public.brain_prompt_suggestions SET prompt =
'☕ Sunday morning coffee with a view that never gets old

→ This is why I fell in love with real estate
→ Helping families find their forever home is my passion
→ What does YOUR dream home morning look like?'
WHERE label = 'Weekend Vibes' AND category = 'lifestyle';

UPDATE public.brain_prompt_suggestions SET prompt =
'🏘️ Behind the scenes of what it REALLY takes to close a deal

→ The 3am problem-solving nobody sees
→ Why I fight for every dollar for my clients
→ This is the dedication your home deserves'
WHERE label = 'Day in the Life' AND category = 'lifestyle';

UPDATE public.brain_prompt_suggestions SET prompt =
'❓ Real talk: What''s stopping you from making a move in 2025?

→ Is it the market? The rates? The uncertainty?
→ Drop your biggest concern below 👇
→ I''ll personally respond with real solutions'
WHERE label = 'Q&A' AND category = 'engagement';

UPDATE public.brain_prompt_suggestions SET prompt =
'🏆 Hot take: Renting isn''t always throwing money away

→ Here''s when renting actually makes MORE sense
→ The rent vs buy calculator most agents won''t share
→ Agree or disagree? Let''s debate 👇'
WHERE label = 'Hot Take' AND category = 'engagement';

UPDATE public.brain_prompt_suggestions SET prompt =
'🎄 ''Tis the season to find your dream home - here''s why winter buyers WIN

→ Less competition = more negotiating power
→ Motivated sellers ready to make deals
→ Start the new year in YOUR new home'
WHERE label = 'Holiday' AND category = 'seasonal';

UPDATE public.brain_prompt_suggestions SET prompt =
'🌸 Spring market is HEATING UP - are you ready?

→ The best time to list is sooner than you think
→ Curb appeal tips that attract serious buyers
→ Get your free spring selling strategy session'
WHERE label = 'Spring Market' AND category = 'seasonal';

UPDATE public.brain_prompt_suggestions SET prompt =
'✨ Luxury living redefined: Inside this stunning $2M+ estate

→ Custom finishes that took 2 years to perfect
→ The attention to detail that sets this apart
→ Private tours available by appointment only'
WHERE label = 'Luxury Showcase' AND category = 'luxury';

UPDATE public.brain_prompt_suggestions SET prompt =
'📈 Smart investors are quietly buying in THIS neighborhood - here''s why

→ Cap rates that outperform the stock market
→ Appreciation potential the data is showing
→ The cash flow numbers that make this a no-brainer'
WHERE label = 'Investment Opportunity' AND category = 'investor';

UPDATE public.brain_prompt_suggestions SET prompt =
'🏠 Open House this weekend! Your future home is waiting

→ Fresh cookies, great vibes, and YOUR dream home
→ Bring your questions - I''ll have answers
→ Tag someone who needs to see this property!'
WHERE label = 'Open House' AND category = 'listing';

UPDATE public.brain_prompt_suggestions SET prompt =
'💰 How to build generational wealth through real estate

→ The strategy that turned $20K into $500K
→ Why your first property is the hardest (and most important)
→ Ready to start your wealth journey? Let''s talk'
WHERE label = 'Wealth Building' AND category = 'investor';