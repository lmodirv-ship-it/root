import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface DbProduct {
  id: string;
  name: string;
  price: number;
  original_price: number | null;
  category_id: string | null;
  store_id: string;
  image_url: string | null;
  images: string[] | null;
  description: string | null;
  on_sale: boolean | null;
  rating: number | null;
  colors: string[] | null;
  sizes: string[] | null;
  stock: number | null;
  status: string | null;
  created_at: string;
  category_name?: string;
  category_name_ar?: string;
  store_name?: string;
}

export const useProducts = (options?: {
  category?: string | null;
  storeId?: string | null;
  search?: string;
  onSaleOnly?: boolean;
  limit?: number;
  sortBy?: "price_asc" | "price_desc" | "rating" | "newest";
}) => {
  const [products, setProducts] = useState<DbProduct[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from("products")
      .select("*, categories(name, name_ar), stores(name)")
      .eq("status", "active");

    if (options?.category) {
      query = query.eq("category_id", options.category);
    }
    if (options?.storeId) {
      query = query.eq("store_id", options.storeId);
    }
    if (options?.onSaleOnly) {
      query = query.eq("on_sale", true);
    }
    if (options?.search) {
      query = query.ilike("name", `%${options.search}%`);
    }

    switch (options?.sortBy) {
      case "price_asc":
        query = query.order("price", { ascending: true });
        break;
      case "price_desc":
        query = query.order("price", { ascending: false });
        break;
      case "rating":
        query = query.order("rating", { ascending: false, nullsFirst: false });
        break;
      case "newest":
      default:
        query = query.order("created_at", { ascending: false });
        break;
    }

    const requestedLimit = options?.limit || 1000;
    
    if (requestedLimit <= 1000) {
      query = query.limit(requestedLimit);
      const { data, error: err } = await query;
      if (!err && data) {
        const mapped: DbProduct[] = data.map((p: any) => ({
          ...p,
          category_name: p.categories?.name || null,
          category_name_ar: p.categories?.name_ar || null,
          store_name: p.stores?.name || null,
        }));
        setProducts(mapped);
      }
      setLoading(false);
      return;
    }

    // For limits > 1000, paginate
    let allData: any[] = [];
    let from = 0;
    const batchSize = 1000;
    while (from < requestedLimit) {
      const to = Math.min(from + batchSize - 1, requestedLimit - 1);
      let batchQuery = supabase
        .from("products")
        .select("*, categories(name, name_ar), stores(name)")
        .eq("status", "active")
        .range(from, to);

      if (options?.category) batchQuery = batchQuery.eq("category_id", options.category);
      if (options?.storeId) batchQuery = batchQuery.eq("store_id", options.storeId);
      if (options?.onSaleOnly) batchQuery = batchQuery.eq("on_sale", true);
      if (options?.search) batchQuery = batchQuery.ilike("name", `%${options.search}%`);

      switch (options?.sortBy) {
        case "price_asc": batchQuery = batchQuery.order("price", { ascending: true }); break;
        case "price_desc": batchQuery = batchQuery.order("price", { ascending: false }); break;
        case "rating": batchQuery = batchQuery.order("rating", { ascending: false, nullsFirst: false }); break;
        default: batchQuery = batchQuery.order("created_at", { ascending: false }); break;
      }

      const { data: batchData, error: batchErr } = await batchQuery;
      if (batchErr || !batchData || batchData.length === 0) break;
      allData = [...allData, ...batchData];
      if (batchData.length < batchSize) break;
      from += batchSize;
    }

    const mapped: DbProduct[] = allData.map((p: any) => ({
      ...p,
      category_name: p.categories?.name || null,
      category_name_ar: p.categories?.name_ar || null,
      store_name: p.stores?.name || null,
    }));
    setProducts(mapped);

    setLoading(false);
  }, [options?.category, options?.storeId, options?.search, options?.onSaleOnly, options?.limit, options?.sortBy]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  return { products, loading, refetch: fetchProducts };
};

export const useProductById = (id: string | undefined) => {
  const [product, setProduct] = useState<DbProduct | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) { setLoading(false); return; }
    supabase
      .from("products")
      .select("*, categories(name, name_ar), stores(name)")
      .eq("id", id)
      .single()
      .then(({ data, error }) => {
        if (!error && data) {
          setProduct({
            ...(data as any),
            category_name: (data as any).categories?.name || null,
            category_name_ar: (data as any).categories?.name_ar || null,
            store_name: (data as any).stores?.name || null,
          });
        }
        setLoading(false);
      });
  }, [id]);

  return { product, loading };
};

export const useCategories = () => {
  const [categories, setCategories] = useState<{ id: string; name: string; name_ar: string | null; icon: string | null; image_url: string | null }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("categories")
      .select("id, name, name_ar, icon, image_url")
      .is("parent_id", null)
      .order("name")
      .then(({ data }) => {
        setCategories((data as any) || []);
        setLoading(false);
      });
  }, []);

  return { categories, loading };
};
