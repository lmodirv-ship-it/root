
import { useState, useEffect } from "react";
import { MessageSquare, Store, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface Conversation {
  id: string;
  buyer_id: string;
  seller_id: string;
  store_id: string | null;
  product_id: string | null;
  last_message: string | null;
  last_message_at: string | null;
  created_at: string;
}

interface ConversationListProps {
  onSelect: (conv: Conversation) => void;
  selectedId?: string;
}

const ConversationList = ({ onSelect, selectedId }: ConversationListProps) => {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [stores, setStores] = useState<Record<string, string>>({});
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!user) return;
    fetchConversations();

    const channel = supabase
      .channel("conversations-updates")
      .on("postgres_changes", { event: "*", schema: "public", table: "conversations" }, () => {
        fetchConversations();
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages" }, () => {
        fetchConversations();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const fetchConversations = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("conversations")
      .select("*")
      .order("last_message_at", { ascending: false });

    if (!data) return;
    setConversations(data);

    // Fetch profiles for all participants
    const userIds = new Set<string>();
    const storeIds = new Set<string>();
    data.forEach((c) => {
      userIds.add(c.buyer_id);
      userIds.add(c.seller_id);
      if (c.store_id) storeIds.add(c.store_id);
    });

    const [profilesRes, storesRes] = await Promise.all([
      supabase.from("profiles").select("user_id, full_name").in("user_id", Array.from(userIds)),
      storeIds.size > 0
        ? supabase.from("stores").select("id, name").in("id", Array.from(storeIds))
        : Promise.resolve({ data: [] }),
    ]);

    const pMap: Record<string, string> = {};
    profilesRes.data?.forEach((p) => { pMap[p.user_id] = p.full_name; });
    setProfiles(pMap);

    const sMap: Record<string, string> = {};
    storesRes.data?.forEach((s: any) => { sMap[s.id] = s.name; });
    setStores(sMap);

    // Unread counts
    const counts: Record<string, number> = {};
    await Promise.all(
      data.map(async (c) => {
        const { count } = await supabase
          .from("chat_messages")
          .select("*", { count: "exact", head: true })
          .eq("conversation_id", c.id)
          .eq("is_read", false)
          .neq("sender_id", user.id);
        counts[c.id] = count || 0;
      })
    );
    setUnreadCounts(counts);
  };

  const getOtherName = (conv: Conversation) => {
    if (!user) return "";
    const otherId = conv.buyer_id === user.id ? conv.seller_id : conv.buyer_id;
    return profiles[otherId] || "مستخدم";
  };

  const timeAgo = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "الآن";
    if (mins < 60) return `${mins} د`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} س`;
    return `${Math.floor(hours / 24)} ي`;
  };

  if (conversations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-muted-foreground">
        <MessageSquare className="h-12 w-12 mb-3" />
        <p className="text-sm">لا توجد محادثات بعد</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-border">
      {conversations.map((conv) => (
        <button
          key={conv.id}
          onClick={() => onSelect(conv)}
          className={`w-full text-right p-4 hover:bg-muted/50 transition-colors ${
            selectedId === conv.id ? "bg-primary/5 border-r-2 border-primary" : ""
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-medium text-sm text-foreground truncate">
                  {getOtherName(conv)}
                </span>
                {unreadCounts[conv.id] > 0 && (
                  <Badge className="bg-primary text-primary-foreground text-xs h-5 min-w-[20px] flex items-center justify-center">
                    {unreadCounts[conv.id]}
                  </Badge>
                )}
              </div>
              {conv.store_id && stores[conv.store_id] && (
                <div className="flex items-center gap-1 mt-0.5">
                  <Store className="h-3 w-3 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">{stores[conv.store_id]}</span>
                </div>
              )}
              {conv.last_message && (
                <p className="text-xs text-muted-foreground mt-1 truncate">{conv.last_message}</p>
              )}
            </div>
            {conv.last_message_at && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                <Clock className="h-3 w-3" />
                {timeAgo(conv.last_message_at)}
              </div>
            )}
          </div>
        </button>
      ))}
    </div>
  );
};

export default ConversationList;
