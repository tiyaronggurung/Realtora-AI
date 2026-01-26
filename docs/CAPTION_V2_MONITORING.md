# Caption Engine V2 - Monitoring & Validation Guide

## Quick Reference

| Flag | Purpose | Dependency |
|------|---------|------------|
| `CAPTION_ENGINE_V2_ENABLED` | Activates human writing mode | None |
| `CAPTION_HUMAN_PLUS_AI_ENABLED` | Two-pass editor mode | Requires V2 |
| `CAPTION_STYLE_LEARNING_ENABLED` | Learns user preferences | Requires V2 |
| `DEBUG_CREATIVE_DIRECTOR` | Exposes debug payload | None |

---

## 1. Monitoring Queries (Read-Only SQL)

### 1.1 Caption V2 Export Rate (per day)
```sql
SELECT 
  DATE(created_at) as day,
  COUNT(*) as export_count
FROM brain_events
WHERE event_type = 'caption_generated'
  AND metadata->>'event_subtype' = 'caption_v2_export'
  AND created_at > NOW() - INTERVAL '30 days'
GROUP BY DATE(created_at)
ORDER BY day DESC;
```
**Interpretation**: Rising export counts indicate adoption. A sudden drop may signal UX friction or bugs.

---

### 1.2 Average Edit Count per Export (per day)
```sql
SELECT 
  DATE(created_at) as day,
  AVG((metadata->>'edit_count')::int) as avg_edits,
  COUNT(*) as total_exports
FROM brain_events
WHERE event_type = 'caption_generated'
  AND metadata->>'event_subtype' = 'caption_v2_export'
  AND created_at > NOW() - INTERVAL '30 days'
GROUP BY DATE(created_at)
ORDER BY day DESC;
```
**Interpretation**: 
- `avg_edits < 1.0` = Great - users rarely edit
- `avg_edits 1-2` = Good - light editing
- `avg_edits > 3` = Investigate - captions may miss the mark

---

### 1.3 Average Regenerate Count per Session
```sql
SELECT 
  DATE(created_at) as day,
  AVG((metadata->>'regenerate_count')::int) as avg_regenerates,
  PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY (metadata->>'regenerate_count')::int) as p50_regenerates,
  PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY (metadata->>'regenerate_count')::int) as p90_regenerates
FROM brain_events
WHERE event_type = 'caption_generated'
  AND metadata->>'event_subtype' = 'caption_v2_export'
  AND created_at > NOW() - INTERVAL '30 days'
GROUP BY DATE(created_at)
ORDER BY day DESC;
```
**Interpretation**:
- `p50 < 1` = Excellent - first caption often works
- `p90 > 3` = Users regenerating too often - review intent detection

---

### 1.4 Time to Export Distribution (p50/p90)
```sql
SELECT 
  DATE(created_at) as day,
  PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY (metadata->>'time_to_export_seconds')::int) as p50_seconds,
  PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY (metadata->>'time_to_export_seconds')::int) as p90_seconds,
  COUNT(*) as samples
FROM brain_events
WHERE event_type = 'caption_generated'
  AND metadata->>'event_subtype' = 'caption_v2_export'
  AND metadata->>'time_to_export_seconds' IS NOT NULL
  AND created_at > NOW() - INTERVAL '30 days'
GROUP BY DATE(created_at)
ORDER BY day DESC;
```
**Interpretation**:
- `p50 < 60s` = Fast flow - users quickly approve
- `p90 > 180s` = Some users struggle - may need UX review

---

### 1.5 Learning Drift Check (Emoji Level / Caption Length Over Time)
```sql
SELECT 
  DATE(updated_at) as day,
  AVG(emoji_level) as avg_emoji_level,
  MODE() WITHIN GROUP (ORDER BY caption_length) as mode_caption_length,
  COUNT(*) as profiles_updated
FROM brain_profile
WHERE updated_at > NOW() - INTERVAL '30 days'
GROUP BY DATE(updated_at)
ORDER BY day DESC;
```
**Interpretation**:
- Watch for `avg_emoji_level` creeping toward 0 or 5 (extremes)
- If `mode_caption_length` is always 'short' or 'long', learning may be drifting

---

### 1.6 Cold Start Users (< 5 exports)
```sql
SELECT 
  COUNT(*) as cold_start_users
FROM (
  SELECT user_id, COUNT(*) as exports
  FROM brain_events
  WHERE event_type = 'caption_generated'
    AND metadata->>'event_subtype' = 'caption_v2_export'
  GROUP BY user_id
  HAVING COUNT(*) < 5
) cold_users;
```
**Interpretation**: These users are in half-strength learning mode. Monitor their early experience.

---

### 1.7 V2 vs Legacy Comparison (if both active)
```sql
SELECT 
  metadata->>'writing_mode' as mode,
  COUNT(*) as count,
  AVG((metadata->>'edit_count')::int) as avg_edits,
  AVG((metadata->>'regenerate_count')::int) as avg_regenerates
FROM brain_events
WHERE event_type = 'caption_generated'
  AND created_at > NOW() - INTERVAL '7 days'
GROUP BY metadata->>'writing_mode';
```
**Interpretation**: Compare `human` vs `human_plus_ai` vs `null` (legacy).

---

## 2. Rollout Safety Checklist

### Pre-Rollout Verification

| Check | Expected Behavior | Verify |
|-------|-------------------|--------|
| V2 OFF, H+AI OFF, Learning OFF | Legacy captions only, no debug | ✓ |
| V2 ON, H+AI OFF, Learning OFF | Human mode active, no editor pass | ✓ |
| V2 ON, H+AI ON, Learning OFF | Two-pass flow, no learned prefs | ✓ |
| V2 ON, H+AI ON, Learning ON | Full stack, preferences applied | ✓ |
| V2 OFF, H+AI ON | H+AI silently disabled (hard gate) | ✓ |
| V2 OFF, Learning ON | Learning silently disabled (hard gate) | ✓ |
| DEBUG_CREATIVE_DIRECTOR ON | Debug payload exposed | ✓ |
| DEBUG_CREATIVE_DIRECTOR OFF | No debug payload | ✓ |

### Rollback Plan

1. **Instant disable**: Set all V2 flags to `false` → system reverts to legacy
2. **No schema changes**: No database rollback needed
3. **Feature flags in localStorage**: Browser console: `localStorage.setItem('CAPTION_ENGINE_V2_ENABLED', 'false')`

### Gradual Rollout Stages

| Stage | Users | Duration | Success Criteria |
|-------|-------|----------|------------------|
| Alpha | 1 (developer) | 3 days | No errors, captions feel human |
| Beta | 5-10 users | 7 days | avg_edits < 2, p50 time < 60s |
| GA | All users | - | Stable metrics, positive feedback |

---

## 3. QA Test Scenarios

### Scenario 1: New User Cold Start (0 exports)
- **Setup**: Fresh user, no brain_profile data
- **Expected**: Half-strength learning (0.5x multiplier), default preferences
- **Verify**: Debug shows `coldStartActive: true`, `coldStartMultiplier: 0.5`

### Scenario 2: User with History (10+ exports)
- **Setup**: User with existing brain_profile and 10+ exports
- **Expected**: Full-strength learning, preferences applied
- **Verify**: Debug shows `coldStartActive: false`, `coldStartMultiplier: 1.0`

### Scenario 3: Brand Voice Caps - Luxury Professional
- **Expected**: maxEmojis: 1, no slang, high formality
- **Verify**: Caption has ≤1 emoji, no casual phrases

### Scenario 4: Brand Voice Caps - Conversational Casual
- **Expected**: maxEmojis: 4, slang allowed, low formality
- **Verify**: Caption can have up to 4 emojis, casual tone

### Scenario 5: Intent - Listing Promotion
- **Expected**: Property-focused, descriptive, selling tone
- **Verify**: Caption describes property features

### Scenario 6: Intent - Tips/Educational
- **Expected**: Informative, teaching tone, actionable
- **Verify**: Caption provides value/advice

### Scenario 7: Intent - Engagement
- **Expected**: Question-based, conversation starter
- **Verify**: Caption asks a question or invites comment

### Scenario 8: Human vs Human+AI
- **Expected**: H+AI polishes grammar/flow, never rewrites tone
- **Verify**: Compare raw vs polished - no blocked phrases added

### Scenario 9: Edge Prompts
- **Very short**: "Open house Sunday"
- **Very long**: 500+ character detailed property description
- **Emoji-heavy**: "🏠🔥 New listing 🎉🙌"
- **Verify**: All produce valid, human-sounding captions

---

## 4. Debug Payload Reference

When `DEBUG_CREATIVE_DIRECTOR=true`, response includes:

```json
{
  "debug": {
    "captionEngineV2": {
      "enabled": true,
      "writingMode": "human_plus_ai",
      "brandVoice": "conversational_professional",
      "brandVoiceCaps": {
        "maxEmojis": 3,
        "allowSlang": false,
        "formality": "medium"
      }
    },
    "editorPassApplied": true,
    "editorPassCount": 1,
    "captionStyleLearning": {
      "enabled": true,
      "exportCount": 12,
      "coldStartActive": false,
      "coldStartMultiplier": 1.0,
      "raw": {
        "captionLength": "medium",
        "emojiLevel": 3,
        "ctaStyle": "soft",
        "sentenceStructure": "punchy",
        "lineBreaks": 3
      },
      "clamped": {
        "captionLength": "medium",
        "emojiLevel": 3,
        "ctaStyle": "soft",
        "sentenceStructure": "punchy",
        "lineBreaks": 3
      },
      "brandVoiceCap": {
        "maxEmojis": 3,
        "formality": "medium"
      },
      "platform": "instagram",
      "lengthTarget": { "min": 300, "max": 500 },
      "hardCap": 2200
    }
  }
}
```

---

## 5. How to Enable Flags (Browser Console)

```javascript
// Enable V2 stack
localStorage.setItem('CAPTION_ENGINE_V2_ENABLED', 'true');
localStorage.setItem('CAPTION_HUMAN_PLUS_AI_ENABLED', 'true');
localStorage.setItem('CAPTION_STYLE_LEARNING_ENABLED', 'true');
localStorage.setItem('DEBUG_CREATIVE_DIRECTOR', 'true');

// Disable everything (rollback)
localStorage.setItem('CAPTION_ENGINE_V2_ENABLED', 'false');

// Check current state
console.log({
  v2: localStorage.getItem('CAPTION_ENGINE_V2_ENABLED'),
  humanPlusAI: localStorage.getItem('CAPTION_HUMAN_PLUS_AI_ENABLED'),
  learning: localStorage.getItem('CAPTION_STYLE_LEARNING_ENABLED'),
  debug: localStorage.getItem('DEBUG_CREATIVE_DIRECTOR')
});
```

---

---

## 6. Weekly Beta Report Template

### Report Header
```
Caption V2 Beta Report — Week of [DATE]
Beta Users: [N]
Flags: V2=ON, H+AI=[ON/OFF], Learning=[ON/OFF]
```

### 6.1 Adoption & Volume
```sql
-- V2 vs Legacy export rate (last 7 days)
SELECT 
  CASE 
    WHEN metadata->>'writing_mode' IS NULL THEN 'legacy'
    ELSE metadata->>'writing_mode'
  END as mode,
  COUNT(*) as exports,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 1) as pct
FROM brain_events
WHERE event_type = 'caption_generated'
  AND created_at > NOW() - INTERVAL '7 days'
GROUP BY 1
ORDER BY exports DESC;
```

| Metric | This Week | Last Week | Δ |
|--------|-----------|-----------|---|
| Total exports | — | — | — |
| V2 (human) | — | — | — |
| V2 (human+ai) | — | — | — |
| Legacy | — | — | — |

### 6.2 Quality Signals
```sql
-- Quality metrics (last 7 days, V2 only)
SELECT 
  metadata->>'writing_mode' as mode,
  ROUND(AVG((metadata->>'edit_count')::int), 2) as avg_edits,
  ROUND(AVG((metadata->>'regenerate_count')::int), 2) as avg_regenerates,
  PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY (metadata->>'time_to_export_seconds')::int) as p50_time,
  PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY (metadata->>'time_to_export_seconds')::int) as p90_time
FROM brain_events
WHERE event_type = 'caption_generated'
  AND metadata->>'event_subtype' = 'caption_v2_export'
  AND created_at > NOW() - INTERVAL '7 days'
GROUP BY 1;
```

| Metric | Human | Human+AI | Target |
|--------|-------|----------|--------|
| avg_edits | — | — | < 2.0 |
| avg_regenerates | — | — | < 1.5 |
| p50 time (sec) | — | — | < 60 |
| p90 time (sec) | — | — | < 180 |

### 6.3 Learning Drift Summary
```sql
-- Learning drift check (last 7 days)
SELECT 
  ROUND(AVG(emoji_level), 2) as avg_emoji,
  MIN(emoji_level) as min_emoji,
  MAX(emoji_level) as max_emoji,
  MODE() WITHIN GROUP (ORDER BY caption_length) as mode_length,
  MODE() WITHIN GROUP (ORDER BY cta_style) as mode_cta
FROM brain_profile
WHERE updated_at > NOW() - INTERVAL '7 days';
```

| Dimension | Current Avg | Healthy Range | Status |
|-----------|-------------|---------------|--------|
| emoji_level | — | 1.5 - 3.5 | ✓/⚠️ |
| caption_length mode | — | medium | ✓/⚠️ |
| cta_style mode | — | soft | ✓/⚠️ |

### 6.4 User Feedback (Qualitative)
- Positive: [list any praise]
- Issues: [list any complaints]
- Requests: [list any feature asks]

---

## 7. Default Mode Decision Rules

### When to Default to **Human** Mode
Use `human` as default when:
- ✅ `avg_edits < 1.5` (users rarely change output)
- ✅ `avg_regenerates < 1.0` (first caption usually works)
- ✅ `p50_time < 45s` (fast approval flow)
- ✅ No user complaints about "AI tone"

### When to Default to **Human+AI** Mode
Use `human_plus_ai` as default when:
- ✅ `human+ai avg_edits < human avg_edits` (editor pass reduces edits)
- ✅ `human+ai p50_time < human p50_time` (faster approval)
- ✅ Qualitative feedback prefers polished output
- ⚠️ Watch: editor pass must never add blocked phrases

### Decision Matrix

| Condition | Action |
|-----------|--------|
| H+AI edits < Human edits by >20% | Default H+AI |
| H+AI edits ≈ Human edits (±10%) | Default Human (simpler) |
| H+AI edits > Human edits | Keep Human default |
| Any blocked phrase detected in H+AI | Disable H+AI, investigate |

### Promotion Path
1. **Week 1**: Human only (V2 ON, H+AI OFF)
2. **Week 2**: Add H+AI for power users (opt-in)
3. **Week 3**: If metrics pass, default H+AI for all
4. **Week 4**: Enable Learning for all (if stable)

---

## 8. Kill Switch Protocol

### Severity Levels

| Level | Symptoms | Action |
|-------|----------|--------|
| 🟢 Minor | Occasional off-tone caption | Monitor, no action |
| 🟡 Moderate | avg_edits > 3, user complaints | Disable H+AI, keep V2 |
| 🔴 Critical | Blocked phrases appearing, exports drop >50% | Full disable |

### Kill Switch Commands

#### Level 🟡 — Disable Human+AI Only
```javascript
// Reverts to Human-only mode (keeps V2 benefits)
localStorage.setItem('CAPTION_HUMAN_PLUS_AI_ENABLED', 'false');
```

#### Level 🔴 — Full V2 Disable (Emergency)
```javascript
// Complete revert to legacy captions
localStorage.setItem('CAPTION_ENGINE_V2_ENABLED', 'false');
localStorage.setItem('CAPTION_HUMAN_PLUS_AI_ENABLED', 'false');
localStorage.setItem('CAPTION_STYLE_LEARNING_ENABLED', 'false');
```

### Kill Switch Checklist

Before disabling:
- [ ] Capture current metrics (run weekly report SQL)
- [ ] Document the issue that triggered rollback
- [ ] Note any user IDs affected

After disabling:
- [ ] Verify legacy captions are generating
- [ ] Confirm no errors in edge function logs
- [ ] Notify beta users of temporary rollback

### Recovery Protocol

1. Identify root cause from logs
2. Fix in development environment
3. Re-enable for 1 user (yourself) first
4. Monitor for 24h before wider re-rollout

---

## 9. Beta Cohort Tracking

### Add Beta User Tag (Optional)
```sql
-- Tag beta users for filtering (run once per user)
INSERT INTO brain_events (user_id, event_type, metadata)
VALUES (
  '[USER_ID]',
  'beta_cohort',
  '{"cohort": "caption_v2_beta", "enrolled_at": "2026-01-24"}'::jsonb
);
```

### Filter Reports to Beta Only
```sql
-- Get beta user IDs
WITH beta_users AS (
  SELECT DISTINCT user_id
  FROM brain_events
  WHERE event_type = 'beta_cohort'
    AND metadata->>'cohort' = 'caption_v2_beta'
)
SELECT ...
FROM brain_events
WHERE user_id IN (SELECT user_id FROM beta_users)
  AND ...
```

---

## 10. Success Criteria for GA

Before promoting V2 to General Availability:

| Metric | Target | Actual |
|--------|--------|--------|
| Beta duration | ≥ 5 days | — |
| Beta users | ≥ 5 | — |
| Total V2 exports | ≥ 50 | — |
| avg_edits | < 2.0 | — |
| avg_regenerates | < 1.5 | — |
| p50 time | < 60s | — |
| Blocked phrases in output | 0 | — |
| User complaints | < 2 | — |
| Learning drift (emoji) | 1.5-3.5 | — |

When all targets met: **Proceed to GA + default mode switch.**

---

*Last updated: 2026-01-24*
