import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";

import { supabase } from "@/integrations/supabase/client";

export const packagesQuery = queryOptions({
  queryKey: ["packages"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("packages")
      .select("*")
      .order("created_at")
      .order("id");
    if (error) throw error;
    return data;
  },
});

export const myOrdersQuery = (userId: string) =>
  queryOptions({
    queryKey: ["orders", "mine", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .order("id");
      if (error) throw error;
      return data;
    },
  });

export const allOrdersQuery = queryOptions({
  queryKey: ["orders", "all"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("orders")
      .select("*, profiles(full_name, phone, email)")
      .order("created_at", { ascending: false })
      .order("id")
      .limit(500);
    if (error) throw error;
    return data;
  },
});

const dashboardSchema = z.object({
  total_orders: z.number(),
  total_value: z.number(),
  pending: z.number(),
  upcoming: z.array(
    z.object({
      id: z.string(),
      package_name: z.string(),
      event_date: z.string(),
      guests: z.number(),
      status: z.string(),
      customer: z.string(),
    }),
  ),
  monthly: z.array(z.object({ month: z.string(), count: z.number(), value: z.number() })),
});

export const dashboardQuery = queryOptions({
  queryKey: ["dashboard"],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("dashboard_stats");
    if (error) throw error;
    return dashboardSchema.parse(data);
  },
});
