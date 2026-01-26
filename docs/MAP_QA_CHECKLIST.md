# Performance Intelligence Map — QA Checklist

Use this checklist to verify the map is working correctly before release.

---

## 1. Mock Mode Stability

| Test | Expected | Pass? |
|------|----------|-------|
| Refresh page 10 times | Clusters stay in same positions, same values | ☐ |
| Change period (7d → 30d → 90d) | Values scale appropriately (~4x for 30d, ~12x for 90d) | ☐ |
| Switch geo levels | Different areas appear per level | ☐ |
| Switch layers | Same areas, different color intensities | ☐ |
| "Sample Data" badge visible | Shows in controls area | ☐ |

---

## 2. Fallback Chain (Real Mode)

| Test | Expected | Pass? |
|------|----------|-------|
| Zipcode has no data | Auto-fallback to City level | ☐ |
| City has no data | Auto-fallback to State level | ☐ |
| Fallback message appears | "Not enough data for this zipcode yet — showing city data instead." | ☐ |
| State level has data | No fallback, normal display | ☐ |

---

## 3. Point Cap & Auto-Level Switching

| Test | Expected | Pass? |
|------|----------|-------|
| > 300 points at Zip level | Auto-switch to City level | ☐ |
| User message displayed | "Showing city data — too many zip codes for smooth display" (or similar) | ☐ |
| Map remains smooth | No stuttering during pan/zoom | ☐ |
| Mid-range laptop performance | Smooth interactions | ☐ |
| Mobile performance | Responsive, no lag | ☐ |

---

## 4. CTAs — Generate Content

| Test | Expected | Pass? |
|------|----------|-------|
| Click "Generate content for this area" | Navigates to /dashboard/create | ☐ |
| Location pre-filled | Area name appears in context | ☐ |
| Insight pre-filled | Opportunity/saturated insight or engagement % appears | ☐ |
| Toast confirmation | "Ready to create" message | ☐ |

---

## 5. CTAs — Save Area

| Test | Expected | Pass? |
|------|----------|-------|
| Click "Save this area" | Area saved to neighborhoods | ☐ |
| Toast confirmation | "Area saved!" message | ☐ |
| Duplicate prevention | If area already exists, no duplicate created | ☐ |
| Switch to Research tab | Area visible in "Your Areas" list | ☐ |

---

## 6. Area Snapshot Panel

| Test | Expected | Pass? |
|------|----------|-------|
| Click area cluster | Snapshot panel opens | ☐ |
| Stats display | Posts, Creators, Avg Views, Engagement | ☐ |
| Number formatting | Uses K/M notation (e.g., 2.4K, 1.2M) | ☐ |
| Percentage formatting | Shows 1 decimal (e.g., 4.2%) | ☐ |
| Opportunity badge | Shows when enabled and meets threshold | ☐ |
| "Your Rank" display | Shows when user's area and has enough samples | ☐ |
| "N/A" for insufficient data | When sample_size < threshold | ☐ |
| Close button works | Panel dismisses | ☐ |

---

## 7. Top Areas List

| Test | Expected | Pass? |
|------|----------|-------|
| Engagement tab | Shows top 5 by engagement rate | ☐ |
| Creators tab | Shows top 5 by active users | ☐ |
| Opportunities tab | Shows opportunity zones (when toggle on) | ☐ |
| Click area in list | Map zooms to area, snapshot opens | ☐ |
| Formatting consistent | Same K/M/% formatting as snapshot | ☐ |

---

## 8. Mobile Responsiveness

| Test | Expected | Pass? |
|------|----------|-------|
| Bottom sheet doesn't block map | Can still pan/zoom | ☐ |
| Tapping circles works | Opens area snapshot | ☐ |
| Controls fit on screen | Horizontal scroll if needed | ☐ |
| Touch gestures work | Pinch zoom, pan | ☐ |
| Layer tabs accessible | All 4 visible or scrollable | ☐ |

---

## 9. Data Freshness Indicators

| Test | Expected | Pass? |
|------|----------|-------|
| Time window displayed | "Last 30 days" (or selected period) | ☐ |
| Mode indicator | "Simulated" in mock mode, "Live" in real mode | ☐ |
| Update timestamp | Shows date of last sync (in real mode) | ☐ |

---

## 10. Analytics Events

| Test | Expected | Pass? |
|------|----------|-------|
| Layer change | `map_layer_changed` event logged | ☐ |
| Geo level change | `map_geo_level_changed` event logged | ☐ |
| Period change | `map_period_changed` event logged | ☐ |
| Area clicked | `map_area_clicked` event logged | ☐ |
| Top area clicked | `map_top_area_clicked` event logged | ☐ |
| Generate clicked | `map_generate_clicked` event logged | ☐ |
| Save area clicked | `map_save_area_clicked` event logged | ☐ |
| All events have `source` field | "market_map" value present | ☐ |

---

## Sign-Off

| Role | Name | Date | Signature |
|------|------|------|-----------|
| QA Lead | | | |
| Dev Lead | | | |
| Product | | | |

---

*Last Updated: January 26, 2026*
