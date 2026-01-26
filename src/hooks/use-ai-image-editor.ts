import { useState, useEffect } from 'react';

const FEATURE_FLAG_KEY = 'AI_IMAGE_EDITOR_ENABLED';

export function useAIImageEditor() {
  const [isEnabled, setIsEnabled] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(FEATURE_FLAG_KEY);
    // Default OFF - only enabled if explicitly set to 'true'
    setIsEnabled(stored === 'true');
  }, []);

  const toggle = () => {
    const newValue = !isEnabled;
    localStorage.setItem(FEATURE_FLAG_KEY, String(newValue));
    setIsEnabled(newValue);
  };

  const enable = () => {
    localStorage.setItem(FEATURE_FLAG_KEY, 'true');
    setIsEnabled(true);
  };

  const disable = () => {
    localStorage.setItem(FEATURE_FLAG_KEY, 'false');
    setIsEnabled(false);
  };

  return {
    isEnabled,
    toggle,
    enable,
    disable,
  };
}
