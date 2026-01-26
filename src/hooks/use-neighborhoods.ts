import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface Neighborhood {
  id: string;
  name: string;
  zip: string;
  isCustom?: boolean;
}

// Default neighborhoods shown when user is not logged in or has no saved areas
const defaultNeighborhoods: Neighborhood[] = [
  { id: "1", name: "Beverly Hills", zip: "90210" },
  { id: "2", name: "Santa Monica", zip: "90401" },
  { id: "3", name: "Manhattan", zip: "10001" },
  { id: "4", name: "Miami Beach", zip: "33139" },
  { id: "5", name: "Austin", zip: "78701" },
];

export function useNeighborhoods() {
  const { user } = useAuth();
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>(defaultNeighborhoods);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch neighborhoods from database
  useEffect(() => {
    async function fetchNeighborhoods() {
      if (!user) {
        setNeighborhoods(defaultNeighborhoods);
        setIsLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("user_neighborhoods")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (error) throw error;

        if (data && data.length > 0) {
          setNeighborhoods(
            data.map((n) => ({
              id: n.id,
              name: n.name,
              zip: n.zip,
              isCustom: true,
            }))
          );
        } else {
          // User has no saved neighborhoods, show defaults
          setNeighborhoods(defaultNeighborhoods);
        }
      } catch (error) {
        console.error("Error fetching neighborhoods:", error);
        setNeighborhoods(defaultNeighborhoods);
      } finally {
        setIsLoading(false);
      }
    }

    fetchNeighborhoods();
  }, [user]);

  const addNeighborhood = async (city: string, zip: string): Promise<Neighborhood | null> => {
    if (!city.trim() && !zip.trim()) {
      toast.error("Please enter a zip code or city name");
      return null;
    }

    const name = city.trim() || `Area ${zip}`;
    const zipCode = zip.trim();

    // Check if already exists locally
    const exists = neighborhoods.find(
      (n) => n.zip === zipCode || n.name.toLowerCase() === name.toLowerCase()
    );

    if (exists) {
      toast.info(`Selected existing area: ${exists.name}`);
      return exists;
    }

    // If user is logged in, save to database
    if (user) {
      try {
        const { data, error } = await supabase
          .from("user_neighborhoods")
          .insert({
            user_id: user.id,
            name,
            zip: zipCode,
          })
          .select()
          .single();

        if (error) {
          if (error.code === "23505") {
            // Unique constraint violation - already exists
            toast.info("This area is already saved");
            return null;
          }
          throw error;
        }

        const newArea: Neighborhood = {
          id: data.id,
          name: data.name,
          zip: data.zip,
          isCustom: true,
        };

        setNeighborhoods((prev) => [newArea, ...prev]);
        toast.success(`Added ${name} to your areas!`);
        return newArea;
      } catch (error) {
        console.error("Error adding neighborhood:", error);
        toast.error("Failed to save area");
        return null;
      }
    } else {
      // Not logged in - just add locally
      const newArea: Neighborhood = {
        id: `local-${Date.now()}`,
        name,
        zip: zipCode,
        isCustom: true,
      };

      setNeighborhoods((prev) => [newArea, ...prev]);
      toast.success(`Added ${name} to your areas!`);
      return newArea;
    }
  };

  const removeNeighborhood = async (id: string) => {
    const area = neighborhoods.find((n) => n.id === id);
    if (!area) return;

    // If it's a default (non-custom) area, just remove from local state
    if (!area.isCustom) {
      setNeighborhoods((prev) => prev.filter((n) => n.id !== id));
      toast.success("Area removed");
      return;
    }

    // If user is logged in and it's a custom area, delete from database
    if (user) {
      try {
        const { error } = await supabase
          .from("user_neighborhoods")
          .delete()
          .eq("id", id)
          .eq("user_id", user.id);

        if (error) throw error;

        setNeighborhoods((prev) => prev.filter((n) => n.id !== id));
        toast.success("Area removed");
      } catch (error) {
        console.error("Error removing neighborhood:", error);
        toast.error("Failed to remove area");
      }
    } else {
      setNeighborhoods((prev) => prev.filter((n) => n.id !== id));
      toast.success("Area removed");
    }
  };

  const addQuickArea = async (name: string, zip: string): Promise<Neighborhood | null> => {
    const exists = neighborhoods.find((n) => n.zip === zip);
    if (exists) {
      return exists;
    }

    if (user) {
      try {
        const { data, error } = await supabase
          .from("user_neighborhoods")
          .insert({
            user_id: user.id,
            name,
            zip,
          })
          .select()
          .single();

        if (error) {
          if (error.code === "23505") {
            return null;
          }
          throw error;
        }

        const newArea: Neighborhood = {
          id: data.id,
          name: data.name,
          zip: data.zip,
          isCustom: true,
        };

        setNeighborhoods((prev) => [...prev, newArea]);
        toast.success(`Added ${name}!`);
        return newArea;
      } catch (error) {
        console.error("Error adding quick area:", error);
        return null;
      }
    } else {
      const newArea: Neighborhood = {
        id: `quick-${zip}`,
        name,
        zip,
        isCustom: true,
      };
      setNeighborhoods((prev) => [...prev, newArea]);
      toast.success(`Added ${name}!`);
      return newArea;
    }
  };

  return {
    neighborhoods,
    isLoading,
    addNeighborhood,
    removeNeighborhood,
    addQuickArea,
  };
}
