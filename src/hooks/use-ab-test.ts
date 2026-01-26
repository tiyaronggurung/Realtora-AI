import { useState, useEffect } from 'react';

type Variant = 'A' | 'B';

interface ABTestResult {
  variant: Variant;
  isVariantA: boolean;
  isVariantB: boolean;
}

/**
 * Simple A/B testing hook that persists variant assignment in localStorage.
 * @param testName - Unique identifier for this test
 * @param distribution - Percentage (0-100) that should see variant B (default: 50)
 */
export function useABTest(testName: string, distribution = 50): ABTestResult {
  const [variant, setVariant] = useState<Variant>('A');

  useEffect(() => {
    const storageKey = `ab_test_${testName}`;
    const stored = localStorage.getItem(storageKey);

    if (stored === 'A' || stored === 'B') {
      setVariant(stored);
    } else {
      // Randomly assign variant based on distribution
      const assigned: Variant = Math.random() * 100 < distribution ? 'B' : 'A';
      localStorage.setItem(storageKey, assigned);
      setVariant(assigned);
    }
  }, [testName, distribution]);

  return {
    variant,
    isVariantA: variant === 'A',
    isVariantB: variant === 'B',
  };
}
