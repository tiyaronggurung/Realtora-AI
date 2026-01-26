import { useEffect, useRef, useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const STORAGE_KEY = "realtora_scroll_positions_v1";

type ScrollPositions = Record<string, number>;

function readPositions(): ScrollPositions {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as ScrollPositions;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writePositions(positions: ScrollPositions) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(positions));
  } catch {
    // ignore (storage might be blocked)
  }
}

function scrollToHash(hash: string) {
  const id = hash.replace(/^#/, "");
  if (!id) return false;

  const el = document.getElementById(id);
  if (!el) return false;

  const offsetTop = el.getBoundingClientRect().top + window.scrollY - 80;
  window.scrollTo({ top: Math.max(0, offsetTop), behavior: "instant" });
  return true;
}

/**
 * Restores scroll position on browser back/forward (POP), and supports hash anchors like /#footer.
 * Uses useLayoutEffect for instant, flicker-free scroll restoration.
 */
export function ScrollRestoration() {
  const location = useLocation();
  const navigationType = useNavigationType(); // POP | PUSH | REPLACE
  const prevKeyRef = useRef(location.key);
  const savedPositionsRef = useRef<ScrollPositions>({});

  // Save scroll position before navigation (on every scroll)
  useEffect(() => {
    const handleScroll = () => {
      if (location.key) {
        savedPositionsRef.current[location.key] = window.scrollY;
        writePositions(savedPositionsRef.current);
      }
    };

    // Save immediately and on scroll
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [location.key]);

  // Restore scroll position synchronously using useLayoutEffect (before paint)
  useLayoutEffect(() => {
    const positions = readPositions();
    savedPositionsRef.current = positions;

    // If URL contains a hash (/#footer), scroll to that element instantly
    if (location.hash) {
      scrollToHash(location.hash);
      return;
    }

    // If user used browser back/forward, restore the saved scroll position instantly
    if (navigationType === "POP") {
      const y = positions[location.key];
      if (typeof y === "number") {
        window.scrollTo({ top: y, behavior: "instant" });
        return;
      }
    }

    // Default behavior: go to top on normal navigation (PUSH/REPLACE)
    if (prevKeyRef.current !== location.key) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }

    prevKeyRef.current = location.key;
  }, [location.key, location.hash, navigationType]);

  return null;
}
