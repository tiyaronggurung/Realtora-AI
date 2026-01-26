# Real-Data Cutover Plan — Standard Operating Procedure

This document outlines the steps to transition the Performance Intelligence Map and Performance Page from mock data to real aggregated data.

---

## Prerequisites

Before starting the cutover:

- [ ] `user_performance_daily` table exists and has RLS policies
- [ ] `user_performance_weekly` table exists and has RLS policies
- [ ] `area_benchmarks` table exists and has RLS policies
- [ ] `app_settings` table has `benchmarks_mode` key (currently set to `"mock"`)
- [ ] `aggregate_user_weekly_stats()` function exists
- [ ] `compute_area_benchmark()` function exists
- [ ] `get_user_performance_stats()` function exists

---

## Step 1: Start Data Ingestion

### 1.1 Enable Daily Performance Tracking

Ensure the application is logging daily performance metrics:

```sql
-- Verify data is being inserted
SELECT COUNT(*), MIN(date), MAX(date) 
FROM user_performance_daily;
```

Expected: Rows should be appearing daily with recent dates.

### 1.2 Verify Data Quality

```sql
-- Check for null/zero values
SELECT 
  COUNT(*) as total,
  COUNT(CASE WHEN views = 0 THEN 1 END) as zero_views,
  COUNT(CASE WHEN posts_count = 0 THEN 1 END) as zero_posts,
  AVG(engagement_rate) as avg_engagement
FROM user_performance_daily
WHERE date >= CURRENT_DATE - INTERVAL '7 days';
```

---

## Step 2: Run Weekly Aggregation

### 2.1 Execute Weekly Aggregation

Run for each user with data:

```sql
-- Get users with daily data
SELECT DISTINCT user_id FROM user_performance_daily;

-- For each user, aggregate their weekly stats
SELECT public.aggregate_user_weekly_stats(
  'USER_ID_HERE'::uuid, 
  DATE_TRUNC('week', CURRENT_DATE)::date
);
```

Or create a batch job:

```sql
-- Aggregate for all users for current week
DO $$
DECLARE
  _user RECORD;
  _week_start DATE := DATE_TRUNC('week', CURRENT_DATE)::date;
BEGIN
  FOR _user IN SELECT DISTINCT user_id FROM user_performance_daily LOOP
    PERFORM public.aggregate_user_weekly_stats(_user.user_id, _week_start);
  END LOOP;
END $$;
```

### 2.2 Verify Weekly Data

```sql
SELECT COUNT(*), MIN(week_start), MAX(week_start)
FROM user_performance_weekly;
```

---

## Step 3: Compute Area Benchmarks

### 3.1 Identify Areas with Data

```sql
-- Get cities with data
SELECT DISTINCT p.primary_city, COUNT(DISTINCT upd.user_id) as agent_count
FROM user_performance_daily upd
JOIN profiles p ON p.user_id = upd.user_id
WHERE p.primary_city IS NOT NULL
GROUP BY p.primary_city
HAVING COUNT(DISTINCT upd.user_id) >= 3;  -- Minimum threshold
```

### 3.2 Compute Benchmarks for Each Area

```sql
-- For each city with enough agents
SELECT public.compute_area_benchmark('city', 'Los Angeles', 30);
SELECT public.compute_area_benchmark('city', 'New York', 30);
-- ... repeat for all qualifying cities

-- Also compute for 7-day and 90-day periods
SELECT public.compute_area_benchmark('city', 'Los Angeles', 7);
SELECT public.compute_area_benchmark('city', 'Los Angeles', 90);
```

### 3.3 Verify Benchmark Data

```sql
SELECT 
  area_type, 
  area_value, 
  period_days,
  agent_count,
  sample_size,
  avg_views,
  avg_engagement,
  calculated_at
FROM area_benchmarks
ORDER BY calculated_at DESC;
```

---

## Step 4: Verify Sample Sizes and Distributions

### 4.1 Check Threshold Compliance

```sql
-- Verify areas meet minimum thresholds
-- ZIP: 20, City: 30, State: 50
SELECT 
  area_type,
  COUNT(*) as total_areas,
  COUNT(CASE WHEN sample_size >= 20 AND area_type = 'zipcode' THEN 1 END) as valid_zips,
  COUNT(CASE WHEN sample_size >= 30 AND area_type = 'city' THEN 1 END) as valid_cities,
  COUNT(CASE WHEN sample_size >= 50 AND area_type = 'state' THEN 1 END) as valid_states
FROM area_benchmarks
GROUP BY area_type;
```

### 4.2 Check Data Distribution

```sql
-- Verify realistic distributions
SELECT 
  area_type,
  AVG(avg_views) as mean_views,
  MIN(avg_views) as min_views,
  MAX(avg_views) as max_views,
  AVG(avg_engagement) as mean_engagement,
  AVG(agent_count) as mean_agents
FROM area_benchmarks
GROUP BY area_type;
```

---

## Step 5: Flip the Switch

### 5.1 Update benchmarks_mode Setting

```sql
-- Switch from mock to real
UPDATE app_settings 
SET 
  value = '"real"',
  updated_at = NOW(),
  updated_by = auth.uid()
WHERE key = 'benchmarks_mode';
```

Or via Admin Debug Panel:
1. Open app with PIN 1974
2. Navigate to Benchmarks Mode section
3. Switch toggle from "Mock" to "Real"

### 5.2 Verify Switch Applied

```sql
SELECT key, value, updated_at 
FROM app_settings 
WHERE key = 'benchmarks_mode';
```

Expected: `value = "real"`

---

## Step 6: Monitor and Validate

### 6.1 Check Admin Analytics Dashboard

Navigate to Admin → Analytics and verify:
- [ ] Map usage events appearing
- [ ] No error spikes in logs
- [ ] User engagement with real data

### 6.2 Check Error Logs

```sql
-- Check for recent errors
SELECT * FROM postgres_logs
WHERE event_message ILIKE '%benchmark%' OR event_message ILIKE '%performance%'
ORDER BY timestamp DESC
LIMIT 50;
```

### 6.3 Monitor Edge Function Logs

Check `generate-content` and `smart-content-generator` for:
- [ ] No benchmark-related errors
- [ ] Normal response times
- [ ] Successful data fetches

---

## Step 7: Rollback Plan (If Needed)

If issues are discovered:

```sql
-- Immediate rollback to mock mode
UPDATE app_settings 
SET 
  value = '"mock"',
  updated_at = NOW()
WHERE key = 'benchmarks_mode';
```

The system will immediately return to using mock data.

---

## Post-Cutover Maintenance

### Weekly Tasks

1. **Run aggregation jobs** every Monday:
   ```sql
   -- Aggregate previous week for all users
   DO $$
   DECLARE
     _user RECORD;
     _week_start DATE := (CURRENT_DATE - INTERVAL '7 days')::date;
   BEGIN
     FOR _user IN SELECT DISTINCT user_id FROM user_performance_daily LOOP
       PERFORM public.aggregate_user_weekly_stats(_user.user_id, _week_start);
     END LOOP;
   END $$;
   ```

2. **Recompute area benchmarks**:
   ```sql
   -- Recompute for all areas
   DO $$
   DECLARE
     _area RECORD;
   BEGIN
     FOR _area IN 
       SELECT DISTINCT area_type, area_value FROM area_benchmarks 
     LOOP
       PERFORM public.compute_area_benchmark(_area.area_type, _area.area_value, 7);
       PERFORM public.compute_area_benchmark(_area.area_type, _area.area_value, 30);
       PERFORM public.compute_area_benchmark(_area.area_type, _area.area_value, 90);
     END LOOP;
   END $$;
   ```

### Monthly Reviews

- [ ] Check sample size growth
- [ ] Add new areas that now meet thresholds
- [ ] Review analytics for map engagement
- [ ] Adjust thresholds if needed

---

## Contacts

| Role | Name | Contact |
|------|------|---------|
| Dev Lead | | |
| Data/Analytics | | |
| Product Owner | | |

---

*Document Version: 1.0*  
*Last Updated: January 26, 2026*
