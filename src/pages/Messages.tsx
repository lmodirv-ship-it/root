
import { useState, useEffect } from "react";
import { MessageSquare } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ConversationList from "@/components/ConversationList";
import ChatThread from "@/components/ChatThread";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

const Messages = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [selected, setSelected] = useState<any>(null);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  // Auto-select conversation from URL
  useEffect(() => {
    const convId = searchParams.get("conv");
    if (convId && user) {
      supabase.from("conversations").select("*").eq("id", convId).single().then(({ data }) => {
        if (data) setSelected(data);
      });
    }
  }, [searchParams, user]);

  useEffect(() => {
    if (!loading && !user) navigate("/login");
  }, [user, loading]);

  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("user_id, full_name").then(({ data }) => {
      const map: Record<string, string> = {};
      data?.forEach((p) => { map[p.user_id] = p.full_name; });
      setProfiles(map);
    });
  }, [user]);

  const getOtherName = (conv: any) => {
    if (!user) return "";
    const otherId = conv.buyer_id === user.id ? conv.seller_id : conv.buyer_id;
    return profiles[otherId] || "مستخدم";
  };

  if (loading) return null;

  return (
    <div className="flex min-h-screen flex-col bg-background" dir="rtl">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 py-6">
        <div className="flex items-center gap-2 mb-4">
          <MessageSquare className="h-6 w-6 text-primary" />
          <h1 className="text-xl font-display font-bold text-foreground">الرسائل</h1>
        </div>

        <div className="rounded-2xl border border-border bg-card overflow-hidden" style={{ height: "calc(100vh - 220px)" }}>
          <div className="flex h-full">
            {/* Conversation list */}
            {(!isMobile || !selected) && (
              <div className={`${isMobile ? "w-full" : "w-80 border-l border-border"} overflow-y-auto`}>
                <ConversationList
                  onSelect={(conv) => setSelected(conv)}
                  selectedId={selected?.id}
                />
              </div>
            )}

            {/* Chat thread */}
            {(!isMobile || selected) && (
              <div className="flex-1 flex flex-col">
                {selected ? (
                  <ChatThread
                    conversationId={selected.id}
                    otherName={getOtherName(selected)}
                    onBack={isMobile ? () => setSelected(null) : undefined}
                  />
                ) : (
                  <div className="flex-1 flex items-center justify-center text-muted-foreground">
                    <div className="text-center">
                      <MessageSquare className="h-16 w-16 mx-auto mb-3 opacity-30" />
                      <p>اختر محادثة لبدء المراسلة</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Messages;
