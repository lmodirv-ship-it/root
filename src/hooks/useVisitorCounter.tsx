import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const useVisitorTracker = () => {
  useEffect(() => {
    const track = async () => {
      const sessionKey = "souk_visit_tracked";
      if (sessionStorage.getItem(sessionKey)) return;
      
      await supabase.from("site_visits").insert({
        page: window.location.pathname,
        referrer: document.referrer || null,
        user_agent: navigator.userAgent,
      });
      sessionStorage.setItem(sessionKey, "1");
    };
    track();
  }, []);
};

export const useVisitorCount = () => {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase.rpc("get_visitor_count");
      if (typeof data === "number") setCount(data);
    };
    fetch();
  }, []);

  return count;
};
