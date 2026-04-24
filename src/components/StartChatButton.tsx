
import { useState } from "react";
import { MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface StartChatButtonProps {
  sellerId: string;
  storeId?: string;
  productId?: string;
  className?: string;
}

const StartChatButton = ({ sellerId, storeId, productId, className }: StartChatButtonProps) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    if (!user) {
      navigate("/login");
      return;
    }
    if (user.id === sellerId) return;

    setLoading(true);
    try {
      // Check existing conversation
      let query = supabase
        .from("conversations")
        .select("id")
        .eq("buyer_id", user.id)
        .eq("seller_id", sellerId);

      if (storeId) query = query.eq("store_id", storeId);

      const { data: existing } = await query.maybeSingle();

      if (existing) {
        navigate(`/messages?conv=${existing.id}`);
        return;
      }

      // Create new conversation
      const { data: conv, error } = await supabase
        .from("conversations")
        .insert({
          buyer_id: user.id,
          seller_id: sellerId,
          store_id: storeId || null,
          product_id: productId || null,
        })
        .select("id")
        .single();

      if (error) throw error;
      navigate(`/messages?conv=${conv.id}`);
    } catch (err: any) {
      toast({ title: "خطأ", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  if (user?.id === sellerId) return null;

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleClick}
      disabled={loading}
      className={className}
    >
      <MessageSquare className="h-4 w-4 ml-1" />
      راسل البائع
    </Button>
  );
};

export default StartChatButton;
