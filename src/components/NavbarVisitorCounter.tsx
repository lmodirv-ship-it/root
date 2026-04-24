import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Eye } from "lucide-react";

const NavbarVisitorCounter = () => {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let mounted = true;
    const fetchCount = async () => {
      const { data } = await supabase.rpc("get_visitor_count");
      if (mounted && typeof data === "number") setCount(data);
    };
    fetchCount();
    const interval = setInterval(fetchCount, 60_000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  if (count === null) return null;

  return (
    <div
      className="hidden md:flex flex-col items-center justify-center px-2 py-1 rounded-lg bg-secondary/50"
      title="عدد الزوار الإجمالي"
    >
      <div className="flex items-center gap-1">
        <Eye className="h-4 w-4 text-accent" />
        <span className="text-xs font-bold text-foreground tabular-nums">
          {count.toLocaleString()}
        </span>
      </div>
      <span className="text-[9px] text-muted-foreground">زوار</span>
    </div>
  );
};

export default NavbarVisitorCounter;
