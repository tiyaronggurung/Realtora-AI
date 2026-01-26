import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface MaintenanceConfig {
  enabled: boolean;
  message: string;
}

export function useMaintenanceMode() {
  const [config, setConfig] = useState<MaintenanceConfig>({ enabled: false, message: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMaintenanceMode = async () => {
      try {
        const { data, error } = await supabase
          .from('app_settings')
          .select('value')
          .eq('key', 'maintenance_mode')
          .single();

        if (error) {
          console.error('Error fetching maintenance mode:', error);
          setConfig({ enabled: false, message: '' });
        } else if (data && data.value) {
          const value = data.value as unknown as MaintenanceConfig;
          setConfig({
            enabled: value.enabled ?? false,
            message: value.message ?? 'We are currently under maintenance. Please check back soon!'
          });
        }
      } catch (err) {
        console.error('Error:', err);
        setConfig({ enabled: false, message: '' });
      } finally {
        setLoading(false);
      }
    };

    fetchMaintenanceMode();
  }, []);

  return { isMaintenanceMode: config.enabled, message: config.message, loading };
}
