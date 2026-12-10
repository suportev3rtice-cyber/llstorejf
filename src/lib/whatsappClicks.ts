import {
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  supabase,
} from "./supabase";

export interface WhatsAppClickItem {
  product_id: string;
  name: string;
  slug: string;
  size: string;
  quantity: number;
  price: number;
}

export interface WhatsAppClickRecord {
  id: string;
  created_at: string;
  items: WhatsAppClickItem[];
  combo_key: string;
  total: number;
  payment_method: string;
  sold: boolean;
  sold_at: string | null;
}

export type ReportPeriod = "today" | "7d" | "30d" | "all";

const DEDUP_STORAGE_KEY = "llstore_wa_click_dedup_v1";
const DEDUP_WINDOW_MS = 10 * 60 * 1000; // 10 minutos

interface DedupEntry {
  sig: string;
  ts: number;
}

function buildComboKey(items: WhatsAppClickItem[]): string {
  return Array.from(
    new Set(items.map((item) => item.product_id).filter(Boolean))
  )
    .sort()
    .join("+");
}

function buildSignature(
  items: WhatsAppClickItem[],
  paymentMethod: string
): string {
  const normalizedItems = [...items]
    .map((i) => `${i.product_id}|${i.size}|${i.quantity}`)
    .sort();
  return JSON.stringify({
    items: normalizedItems,
    payment_method: paymentMethod,
  });
}

function shouldSkipDuplicate(sig: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    const now = Date.now();
    const raw = window.localStorage.getItem(DEDUP_STORAGE_KEY);
    const entries: DedupEntry[] = raw ? JSON.parse(raw) : [];
    const validEntries = Array.isArray(entries)
      ? entries.filter(
          (e) =>
            e &&
            typeof e.sig === "string" &&
            typeof e.ts === "number" &&
            now - e.ts < DEDUP_WINDOW_MS
        )
      : [];

    const alreadyRecorded = validEntries.some((e) => e.sig === sig);
    if (alreadyRecorded) {
      window.localStorage.setItem(
        DEDUP_STORAGE_KEY,
        JSON.stringify(validEntries)
      );
      return true;
    }

    validEntries.push({ sig, ts: now });
    window.localStorage.setItem(
      DEDUP_STORAGE_KEY,
      JSON.stringify(validEntries)
    );
    return false;
  } catch {
    return false;
  }
}

/**
 * Registra clique de finalização no WhatsApp de forma assíncrona (fire-and-forget)
 * usando keepalive: true para nunca bloquear a abertura do popup/link do WhatsApp.
 */
export function trackWhatsAppClick(params: {
  items: WhatsAppClickItem[];
  total: number;
  paymentMethod: string;
}): void {
  try {
    const { items, total, paymentMethod } = params;
    if (!items.length || !paymentMethod) return;

    const sig = buildSignature(items, paymentMethod);
    if (shouldSkipDuplicate(sig)) {
      return;
    }

    const payload = {
      items,
      combo_key: buildComboKey(items),
      total: Number(total.toFixed(2)),
      payment_method: paymentMethod,
    };

    void fetch(`${SUPABASE_URL}/rest/v1/whatsapp_clicks`, {
      method: "POST",
      keepalive: true,
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify(payload),
    }).catch(() => {
      // Ignora erros para que o checkout nunca falhe por causa da métrica
    });
  } catch {
    // Ignora erros para que o checkout nunca falhe por causa da métrica
  }
}

function getPeriodStartIso(period: ReportPeriod): string | null {
  if (period === "all") return null;
  const now = new Date();
  if (period === "today") {
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      0,
      0,
      0,
      0
    );
    return startOfToday.toISOString();
  }
  const days = period === "7d" ? 7 : 30;
  const start = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return start.toISOString();
}

function mapClickRow(row: Record<string, unknown>): WhatsAppClickRecord {
  const rawItems = Array.isArray(row.items) ? row.items : [];
  const items: WhatsAppClickItem[] = rawItems.map((entry) => {
    const item = (entry ?? {}) as Record<string, unknown>;
    return {
      product_id: String(item.product_id ?? ""),
      name: String(item.name ?? ""),
      slug: String(item.slug ?? ""),
      size: String(item.size ?? ""),
      quantity: Number(item.quantity ?? 0),
      price: Number(item.price ?? 0),
    };
  });

  return {
    id: String(row.id ?? ""),
    created_at: String(row.created_at ?? ""),
    items,
    combo_key: String(row.combo_key ?? ""),
    total: Number(row.total ?? 0),
    payment_method: String(row.payment_method ?? ""),
    sold: Boolean(row.sold),
    sold_at: row.sold_at ? String(row.sold_at) : null,
  };
}

export async function getWhatsAppClicks(
  period: ReportPeriod
): Promise<WhatsAppClickRecord[]> {
  const startIso = getPeriodStartIso(period);
  const pageSize = 1000;
  let from = 0;
  const allRows: WhatsAppClickRecord[] = [];

  while (true) {
    let query = supabase
      .from("whatsapp_clicks")
      .select("*")
      .order("created_at", { ascending: false })
      .range(from, from + pageSize - 1);

    if (startIso) {
      query = query.gte("created_at", startIso);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(error.message);
    }

    const batch = (data ?? []).map((row) =>
      mapClickRow(row as Record<string, unknown>)
    );
    allRows.push(...batch);

    if (batch.length < pageSize) {
      break;
    }
    from += pageSize;
  }

  return allRows;
}

export async function updateWhatsAppClickSold(
  id: string,
  sold: boolean
): Promise<WhatsAppClickRecord> {
  const soldAt = sold ? new Date().toISOString() : null;
  const { data, error } = await supabase
    .from("whatsapp_clicks")
    .update({ sold, sold_at: soldAt })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return mapClickRow(data as Record<string, unknown>);
}

export async function deleteWhatsAppClick(id: string): Promise<void> {
  const { error } = await supabase
    .from("whatsapp_clicks")
    .delete()
    .eq("id", id);

  if (error) {
    throw new Error(error.message);
  }
}
