import { sql } from "drizzle-orm";
import { db } from "@/db";

async function rows<T>(query: Parameters<typeof db.execute>[0]): Promise<T[]> {
  const result = await db.execute(query);
  return (result.rows ?? []) as T[];
}

const n = (value: unknown): number => {
  if (value === null || value === undefined) return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export type PeriodStat = {
  revenueCents: number;
  costCents: number;
  profitCents: number;
  orders: number;
  units: number;
};

export type DashboardData = {
  today: PeriodStat;
  yesterday: PeriodStat;
  month: PeriodStat;
  prevMonth: PeriodStat;
  year: PeriodStat;
  prevYear: PeriodStat;
  inventory: {
    products: number;
    activeProducts: number;
    units: number;
    costValueCents: number;
    retailValueCents: number;
    lowStock: number;
    outOfStock: number;
    categories: number;
  };
  dailySeries: { day: string; revenueCents: number; profitCents: number }[];
  monthlySeries: { month: string; revenueCents: number; profitCents: number }[];
  topProducts: {
    productId: number | null;
    name: string;
    sku: string;
    units: number;
    revenueCents: number;
    profitCents: number;
  }[];
  categoryBreakdown: { name: string; color: string; revenueCents: number }[];
  lowStockProducts: {
    id: number;
    name: string;
    sku: string;
    stock: number;
    minStock: number;
    unit: string;
  }[];
  recentSales: {
    id: number;
    folio: string;
    customerName: string | null;
    totalCents: number;
    profitCents: number;
    soldAt: string;
    items: number;
  }[];
};

type RawPeriod = {
  revenue: string | null;
  cost: string | null;
  profit: string | null;
  orders: string | null;
  units: string | null;
};

function mapPeriod(row: RawPeriod | undefined): PeriodStat {
  return {
    revenueCents: n(row?.revenue),
    costCents: n(row?.cost),
    profitCents: n(row?.profit),
    orders: n(row?.orders),
    units: n(row?.units),
  };
}

async function periodStat(
  userId: number,
  from: Date,
  to: Date,
): Promise<PeriodStat> {
  const result = await rows<RawPeriod>(sql`
    select
      coalesce(sum(s.total_cents), 0)::bigint as revenue,
      coalesce(sum(s.cost_cents), 0)::bigint as cost,
      coalesce(sum(s.profit_cents), 0)::bigint as profit,
      count(*)::int as orders,
      coalesce((
        select sum(si.quantity)
        from sale_items si
        where si.sale_id in (
          select id from sales
          where user_id = ${userId} and sold_at >= ${from.toISOString()} and sold_at < ${to.toISOString()}
        )
      ), 0)::bigint as units
    from sales s
    where s.user_id = ${userId} and s.sold_at >= ${from.toISOString()} and s.sold_at < ${to.toISOString()}
  `);
  return mapPeriod(result[0]);
}

export async function getDashboardData(userId: number): Promise<DashboardData> {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(startOfToday.getTime() + 86400000);
  const startOfYesterday = new Date(startOfToday.getTime() - 86400000);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfPrevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonthSameDay = new Date(
    now.getFullYear(),
    now.getMonth() - 1,
    now.getDate(),
    now.getHours(),
    now.getMinutes(),
  );
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const startOfPrevYear = new Date(now.getFullYear() - 1, 0, 1);
  const prevYearSameDay = new Date(
    now.getFullYear() - 1,
    now.getMonth(),
    now.getDate(),
    now.getHours(),
    now.getMinutes(),
  );
  const since14 = new Date(startOfToday.getTime() - 13 * 86400000);

  const [
    today,
    yesterday,
    month,
    prevMonth,
    year,
    prevYear,
    inventoryRows,
    dailyRaw,
    monthlyRaw,
    topRaw,
    catRaw,
    lowRaw,
    recentRaw,
  ] = await Promise.all([
    periodStat(userId, startOfToday, endOfToday),
    periodStat(userId, startOfYesterday, startOfToday),
    periodStat(userId, startOfMonth, endOfToday),
    periodStat(userId, startOfPrevMonth, prevMonthSameDay),
    periodStat(userId, startOfYear, endOfToday),
    periodStat(userId, startOfPrevYear, prevYearSameDay),
    rows<{
      products: string;
      active_products: string;
      units: string;
      cost_value: string;
      retail_value: string;
      low_stock: string;
      out_of_stock: string;
      categories: string;
    }>(sql`
      select
        count(*)::int as products,
        count(*) filter (where active)::int as active_products,
        coalesce(sum(stock), 0)::bigint as units,
        coalesce(sum(stock * cost_cents), 0)::bigint as cost_value,
        coalesce(sum(stock * price_cents), 0)::bigint as retail_value,
        count(*) filter (where stock <= min_stock and stock > 0)::int as low_stock,
        count(*) filter (where stock <= 0)::int as out_of_stock,
        (select count(*)::int from categories c where c.user_id = ${userId}) as categories
      from products where user_id = ${userId}
    `),
    rows<{ day: string; revenue: string; profit: string }>(sql`
      select to_char(d.day, 'YYYY-MM-DD') as day,
        coalesce(sum(s.total_cents), 0)::bigint as revenue,
        coalesce(sum(s.profit_cents), 0)::bigint as profit
      from generate_series(${since14.toISOString()}::timestamptz, ${startOfToday.toISOString()}::timestamptz, interval '1 day') as d(day)
      left join sales s
        on s.user_id = ${userId}
        and s.sold_at >= d.day
        and s.sold_at < d.day + interval '1 day'
      group by d.day
      order by d.day
    `),
    rows<{ month: string; revenue: string; profit: string }>(sql`
      select to_char(d.month, 'YYYY-MM') as month,
        coalesce(sum(s.total_cents), 0)::bigint as revenue,
        coalesce(sum(s.profit_cents), 0)::bigint as profit
      from generate_series(${startOfYear.toISOString()}::timestamptz, ${endOfToday.toISOString()}::timestamptz, interval '1 month') as d(month)
      left join sales s
        on s.user_id = ${userId}
        and s.sold_at >= d.month
        and s.sold_at < d.month + interval '1 month'
      group by d.month
      order by d.month
    `),
    rows<{
      product_id: number | null;
      name: string;
      sku: string;
      units: string;
      revenue: string;
      profit: string;
    }>(sql`
      select si.product_id, max(si.product_name) as name, max(si.sku) as sku,
        sum(si.quantity)::bigint as units,
        sum(si.line_total_cents)::bigint as revenue,
        sum(si.line_total_cents - si.line_cost_cents)::bigint as profit
      from sale_items si
      join sales s on s.id = si.sale_id
      where s.user_id = ${userId} and s.sold_at >= ${startOfMonth.toISOString()}
      group by si.product_id
      order by revenue desc
      limit 6
    `),
    rows<{ name: string; color: string; revenue: string }>(sql`
      select coalesce(c.name, 'Sin categoría') as name,
        coalesce(c.color, 'slate') as color,
        sum(si.line_total_cents)::bigint as revenue
      from sale_items si
      join sales s on s.id = si.sale_id
      left join products p on p.id = si.product_id
      left join categories c on c.id = p.category_id
      where s.user_id = ${userId} and s.sold_at >= ${startOfMonth.toISOString()}
      group by c.name, c.color
      order by revenue desc
      limit 8
    `),
    rows<{
      id: number;
      name: string;
      sku: string;
      stock: number;
      min_stock: number;
      unit: string;
    }>(sql`
      select id, name, sku, stock, min_stock, unit
      from products
      where user_id = ${userId} and active and stock <= min_stock
      order by (stock - min_stock) asc
      limit 8
    `),
    rows<{
      id: number;
      folio: string;
      customer_name: string | null;
      total_cents: number;
      profit_cents: number;
      sold_at: string;
      items: string;
    }>(sql`
      select s.id, s.folio, s.customer_name, s.total_cents, s.profit_cents,
        s.sold_at, coalesce(count(si.id), 0)::int as items
      from sales s
      left join sale_items si on si.sale_id = s.id
      where s.user_id = ${userId}
      group by s.id
      order by s.sold_at desc
      limit 7
    `),
  ]);

  const inv = inventoryRows[0];

  return {
    today,
    yesterday,
    month,
    prevMonth,
    year,
    prevYear,
    inventory: {
      products: n(inv?.products),
      activeProducts: n(inv?.active_products),
      units: n(inv?.units),
      costValueCents: n(inv?.cost_value),
      retailValueCents: n(inv?.retail_value),
      categories: n(inv?.categories),
      lowStock: n(inv?.low_stock),
      outOfStock: n(inv?.out_of_stock),
    },
    dailySeries: dailyRaw.map((r) => ({
      day: r.day,
      revenueCents: n(r.revenue),
      profitCents: n(r.profit),
    })),
    monthlySeries: monthlyRaw.map((r) => ({
      month: r.month,
      revenueCents: n(r.revenue),
      profitCents: n(r.profit),
    })),
    topProducts: topRaw.map((r) => ({
      productId: r.product_id,
      name: r.name,
      sku: r.sku,
      units: n(r.units),
      revenueCents: n(r.revenue),
      profitCents: n(r.profit),
    })),
    categoryBreakdown: catRaw.map((r) => ({
      name: r.name,
      color: r.color,
      revenueCents: n(r.revenue),
    })),
    lowStockProducts: lowRaw.map((r) => ({
      id: r.id,
      name: r.name,
      sku: r.sku,
      stock: n(r.stock),
      minStock: n(r.min_stock),
      unit: r.unit,
    })),
    recentSales: recentRaw.map((r) => ({
      id: r.id,
      folio: r.folio,
      customerName: r.customer_name,
      totalCents: n(r.total_cents),
      profitCents: n(r.profit_cents),
      soldAt: new Date(r.sold_at).toISOString(),
      items: n(r.items),
    })),
  };
}

export type ReportRow = {
  label: string;
  revenueCents: number;
  costCents: number;
  profitCents: number;
  orders: number;
};

export async function getReportData(userId: number, from: Date, to: Date) {
  const [byDay, byCategory, byProduct, byPayment, totals] = await Promise.all([
    rows<{ label: string; revenue: string; cost: string; profit: string; orders: string }>(sql`
      select to_char(date_trunc('day', s.sold_at), 'YYYY-MM-DD') as label,
        sum(s.total_cents)::bigint as revenue,
        sum(s.cost_cents)::bigint as cost,
        sum(s.profit_cents)::bigint as profit,
        count(*)::int as orders
      from sales s
      where s.user_id = ${userId} and s.sold_at >= ${from.toISOString()} and s.sold_at < ${to.toISOString()}
      group by 1 order by 1
    `),
    rows<{ label: string; revenue: string; cost: string; profit: string; orders: string }>(sql`
      select coalesce(c.name, 'Sin categoría') as label,
        sum(si.line_total_cents)::bigint as revenue,
        sum(si.line_cost_cents)::bigint as cost,
        sum(si.line_total_cents - si.line_cost_cents)::bigint as profit,
        count(distinct s.id)::int as orders
      from sale_items si
      join sales s on s.id = si.sale_id
      left join products p on p.id = si.product_id
      left join categories c on c.id = p.category_id
      where s.user_id = ${userId} and s.sold_at >= ${from.toISOString()} and s.sold_at < ${to.toISOString()}
      group by 1 order by revenue desc
    `),
    rows<{ label: string; revenue: string; cost: string; profit: string; orders: string }>(sql`
      select max(si.product_name) as label,
        sum(si.line_total_cents)::bigint as revenue,
        sum(si.line_cost_cents)::bigint as cost,
        sum(si.line_total_cents - si.line_cost_cents)::bigint as profit,
        sum(si.quantity)::int as orders
      from sale_items si
      join sales s on s.id = si.sale_id
      where s.user_id = ${userId} and s.sold_at >= ${from.toISOString()} and s.sold_at < ${to.toISOString()}
      group by si.product_id order by revenue desc limit 15
    `),
    rows<{ label: string; revenue: string; cost: string; profit: string; orders: string }>(sql`
      select s.payment_method as label,
        sum(s.total_cents)::bigint as revenue,
        sum(s.cost_cents)::bigint as cost,
        sum(s.profit_cents)::bigint as profit,
        count(*)::int as orders
      from sales s
      where s.user_id = ${userId} and s.sold_at >= ${from.toISOString()} and s.sold_at < ${to.toISOString()}
      group by 1 order by revenue desc
    `),
    periodStat(userId, from, to),
  ]);

  const map = (
    list: { label: string; revenue: string; cost: string; profit: string; orders: string }[],
  ): ReportRow[] =>
    list.map((r) => ({
      label: r.label,
      revenueCents: n(r.revenue),
      costCents: n(r.cost),
      profitCents: n(r.profit),
      orders: n(r.orders),
    }));

  return {
    totals,
    byDay: map(byDay),
    byCategory: map(byCategory),
    byProduct: map(byProduct),
    byPayment: map(byPayment),
  };
}
