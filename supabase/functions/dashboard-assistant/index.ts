import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

async function callGemini(apiKey: string, systemPrompt: string, userMessage: string): Promise<string> {
  const resp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          { role: "user", parts: [{ text: systemPrompt }] },
          { role: "model", parts: [{ text: "فهمت، سأساعدك." }] },
          { role: "user", parts: [{ text: userMessage }] },
        ],
      }),
    }
  );
  if (!resp.ok) {
    const err = await resp.text();
    console.error("Gemini error:", resp.status, err);
    throw new Error(`Gemini API error: ${resp.status}`);
  }
  const data = await resp.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader! } },
    });
    const { data: { user }, error: authErr } = await userClient.auth.getUser();
    if (authErr || !user) {
      return new Response(JSON.stringify({ error: "غير مصرح" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(supabaseUrl, serviceKey);

    let command = "";
    let context = "staff";
    try {
      const body = await req.json();
      command = body.command || "";
      context = body.context || "staff";
    } catch (e) {
      return new Response(JSON.stringify({ success: false, error: "طلب غير صالح" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: roles } = await admin.from("user_roles").select("role").eq("user_id", user.id);
    const userRoles = (roles || []).map((r: any) => r.role);

    const allowedRoles = ["admin", "super_admin", "staff", "supervisor", "supplier"];
    if (!userRoles.some((r: string) => allowedRoles.includes(r))) {
      return new Response(JSON.stringify({ error: "ليس لديك صلاحية" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
    if (!geminiApiKey) {
      return new Response(JSON.stringify({ success: false, error: "GEMINI_API_KEY غير مضبوط" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const systemPrompt = buildSystemPrompt(context, userRoles);
    const aiText = await callGemini(geminiApiKey, systemPrompt, command);

    let actionResult = null;
    try {
      const actionMatch = aiText.match(/\[ACTION:(\w+)\|(.+?)\]/);
      if (actionMatch) {
        const [, actionType, params] = actionMatch;
        actionResult = await executeAction(admin, actionType, params, user.id, userRoles);
      }
    } catch (e) {
      console.error("Action execution error:", e);
    }

    const cleanText = aiText.replace(/\[ACTION:\w+\|.+?\]/g, "").trim();

    return new Response(
      JSON.stringify({ success: true, message: cleanText, action: actionResult }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Dashboard assistant error:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

function buildSystemPrompt(context: string, roles: string[]): string {
  const base = `أنت وكيل ذكي مساعد للوحة التحكم. تتحدث العربية فقط. أجب بإيجاز ووضوح.
إذا طلب المستخدم تنفيذ إجراء، أضف في نهاية ردك علامة الإجراء بالشكل:
[ACTION:نوع_الإجراء|المعاملات]

الإجراءات المتاحة:
- [ACTION:UPDATE_ORDER_STATUS|order_id:xxx,status:processing/shipped/delivered/cancelled/no_answer] - تحديث حالة طلب
- [ACTION:UPDATE_STOCK|product_id:xxx,stock:رقم] - تحديث مخزون منتج
- [ACTION:GET_STATS|type:orders/products/revenue] - جلب إحصائيات
- [ACTION:PROCESS_PENDING|limit:رقم] - معالجة الطلبات المعلقة تلقائياً
- [ACTION:LOW_STOCK_ALERT|threshold:رقم] - تنبيهات المخزون المنخفض
- [ACTION:AUTO_FULFILL|order_id:xxx] - تجهيز طلب تلقائياً
- [ACTION:AUTO_IMPORT|store_id:xxx,category_name:اسم_الفئة,batch_size:رقم] - استيراد منتجات تلقائياً من الويب (يمكن تحديد الفئة مثل Electronics أو Fashion)

إذا طلب المستخدم استيراد منتجات أو إضافة منتجات تلقائياً أو ملء المتجر، استخدم AUTO_IMPORT.
إذا لم يكن الأمر واضحاً، اسأل للتوضيح. لا تنفذ إجراءات خطيرة بدون تأكيد.`;

  const contextMap: Record<string, string> = {
    staff: `\nأنت في لوحة الموظفين. يمكنك مساعدة الموظف في: إدارة الطلبات، تحديث المخزون، معالجة الطلبات المعلقة، مراجعة تنبيهات المخزون.`,
    admin: `\nأنت في لوحة المدير. يمكنك مساعدة المدير في: جميع العمليات، إدارة المستخدمين والأدوار، الإعدادات، التقارير.`,
    super_admin: `\nأنت في لوحة المدير العام. لديك صلاحيات كاملة على كل شيء.`,
    supervisor: `\nأنت في لوحة المُسَيِّر. يمكنك مساعدته في: متابعة الموظفين، مراجعة الطلبات، التقارير.`,
    supplier: `\nأنت في لوحة المورد. يمكنك مساعدته في: إدارة منتجاته، متابعة طلباته، تحديث المخزون.`,
    warehouse: `\nأنت في لوحة المستودع. يمكنك مساعدته في: تجهيز الطلبات، إدارة المخزون، التنبيهات.`,
  };

  return base + (contextMap[context] || "");
}

async function executeAction(admin: any, actionType: string, params: string, userId: string, roles: string[]): Promise<any> {
  const parsed: Record<string, string> = {};
  params.split(",").forEach((p) => {
    const [k, v] = p.split(":");
    if (k && v) parsed[k.trim()] = v.trim();
  });

  switch (actionType) {
    case "UPDATE_ORDER_STATUS": {
      const { order_id, status } = parsed;
      if (!order_id || !status) return { error: "معاملات ناقصة" };
      const { error } = await admin.from("orders").update({ status }).eq("id", order_id);
      return error ? { error: error.message } : { success: true, message: `تم تحديث الطلب إلى ${status}` };
    }
    case "UPDATE_STOCK": {
      const { product_id, stock } = parsed;
      if (!product_id || !stock) return { error: "معاملات ناقصة" };
      const { error } = await admin.from("products").update({ stock: parseInt(stock) }).eq("id", product_id);
      return error ? { error: error.message } : { success: true, message: `تم تحديث المخزون إلى ${stock}` };
    }
    case "GET_STATS": {
      const { type } = parsed;
      if (type === "orders") {
        const { count } = await admin.from("orders").select("*", { count: "exact", head: true });
        const { data: pending } = await admin.from("orders").select("id").eq("status", "pending");
        const { data: delivered } = await admin.from("orders").select("id").eq("status", "delivered");
        return { total: count, pending: pending?.length || 0, delivered: delivered?.length || 0 };
      }
      if (type === "products") {
        const { count } = await admin.from("products").select("*", { count: "exact", head: true });
        const { data: low } = await admin.from("products").select("id").lte("stock", 5);
        return { total: count, low_stock: low?.length || 0 };
      }
      if (type === "revenue") {
        const { data } = await admin.from("orders").select("total").eq("status", "delivered");
        const total = (data || []).reduce((s: number, o: any) => s + Number(o.total), 0);
        return { total_revenue: total };
      }
      return { error: "نوع غير معروف" };
    }
    case "PROCESS_PENDING": {
      const limit = parseInt(parsed.limit || "10");
      const { data: pending } = await admin.from("orders").select("id, order_number").eq("status", "pending").order("created_at", { ascending: true }).limit(limit);
      if (!pending || pending.length === 0) return { message: "لا توجد طلبات معلقة" };
      const ids = pending.map((o: any) => o.id);
      const { error } = await admin.from("orders").update({ status: "processing" }).in("id", ids);
      return error ? { error: error.message } : { success: true, message: `تمت معالجة ${pending.length} طلب`, processed: pending.length };
    }
    case "LOW_STOCK_ALERT": {
      const threshold = parseInt(parsed.threshold || "5");
      const { data } = await admin.from("products").select("id, name, stock").lte("stock", threshold).order("stock", { ascending: true }).limit(20);
      return { products: data || [], count: data?.length || 0 };
    }
    case "AUTO_FULFILL": {
      const { order_id } = parsed;
      if (!order_id) return { error: "معرف الطلب مطلوب" };
      const { error } = await admin.from("order_fulfillment").insert({ order_id, stage: "processing", handled_by: userId });
      if (!error) await admin.from("orders").update({ status: "processing" }).eq("id", order_id);
      return error ? { error: error.message } : { success: true, message: "تم تجهيز الطلب" };
    }
    case "AUTO_IMPORT": {
      const store_id = parsed.store_id;
      const category_name = parsed.category_name || "";
      const batch_size = parseInt(parsed.batch_size || "3");
      let targetStore = store_id;
      if (!targetStore) {
        const { data: stores } = await admin.from("stores").select("id").limit(1);
        if (stores?.length) targetStore = stores[0].id;
        else return { error: "لا يوجد متجر" };
      }
      let category_id = null;
      if (category_name) {
        const { data: cats } = await admin.from("categories").select("id, name, name_ar").ilike("name", `%${category_name}%`);
        if (!cats?.length) {
          const { data: cats2 } = await admin.from("categories").select("id, name, name_ar").ilike("name_ar", `%${category_name}%`);
          if (cats2?.length) category_id = cats2[0].id;
        } else {
          category_id = cats[0].id;
        }
      }
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      try {
        const importRes = await fetch(`${supabaseUrl}/functions/v1/auto-import-products`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${serviceKey}` },
          body: JSON.stringify({ store_id: targetStore, category_id, category_name: category_name || "", batch_size }),
        });
        const importData = await importRes.json();
        if (importData.success) {
          return { success: true, message: `تم استيراد ${importData.imported} منتج${importData.skipped > 0 ? ` (تم تخطي ${importData.skipped} مكرر)` : ""}`, imported: importData.imported, skipped: importData.skipped, products: importData.products };
        }
        return { error: importData.error || "فشل الاستيراد" };
      } catch (e) {
        return { error: "فشل الاتصال بخدمة الاستيراد" };
      }
    }
    default:
      return { error: "إجراء غير معروف" };
  }
}
