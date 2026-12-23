import { sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { todayIST } from "@/lib/data";
import { route } from "@/lib/server/api";
import { driversWithStats } from "@/lib/server/drivers";
import { requireMember } from "@/lib/server/viewer";

const run = async <T>(query: SQL) => (await db.execute(query)).rows as T[];

/** Aggregates for Overview, Delivery Intelligence and Reports, computed in India time. */
export const GET = route(async (req) => {
  const viewer = await requireMember(req.headers);
  const days = [7, 14, 30, 90, 365].includes(Number(req.nextUrl.searchParams.get("days"))) ? Number(req.nextUrl.searchParams.get("days")) : 30;
  const company = viewer.companyId;
  const since = todayIST(-(days - 1));
  const today = todayIST();
  const ist = (column: string) => sql.raw(`(${column} at time zone 'Asia/Kolkata')::date`);
  const open = sql.raw(`status not in ('Delivered','Returned','Cancelled')`);
  const inRange = sql`company_id = ${company} and ${ist("created_at")} >= ${since}`;
  const from = sql`(${since}::timestamp at time zone 'Asia/Kolkata')`;

  const [totals, byStatus, byService, daily, lanes, cities, risk, money, hubs, exceptions, drivers, events] = await Promise.all([
    run<{ booked: number; delivered: number; on_time: number; revenue: string; avg_hours: number | null; failed: number; open: number }>(sql`
      select count(*)::int as booked,
        count(*) filter (where status = 'Delivered')::int as delivered,
        count(*) filter (where status = 'Delivered' and ${ist("delivered_at")} <= expected_delivery_date)::int as on_time,
        coalesce(sum(total_paise) filter (where status <> 'Cancelled'), 0)::bigint as revenue,
        (avg(extract(epoch from delivered_at - created_at)) filter (where status = 'Delivered') / 3600)::float as avg_hours,
        count(*) filter (where status in ('Delivery Failed','Return Initiated','Returned'))::int as failed,
        count(*) filter (where ${open})::int as open
      from shipment where ${inRange}`),
    run<{ label: string; value: number }>(sql`select status as label, count(*)::int as value from shipment where ${inRange} group by status order by value desc`),
    run<{ label: string; value: number; revenue: string }>(sql`
      select service as label, count(*)::int as value, coalesce(sum(total_paise) filter (where status <> 'Cancelled'), 0)::bigint as revenue
      from shipment where ${inRange} group by service order by value desc`),
    run<{ date: string; booked: number; delivered: number; failed: number; revenue: string }>(sql`
      with d as (select generate_series(${since}::date, ${today}::date, interval '1 day')::date as date),
      b as (select ${ist("created_at")} as date, count(*)::int as booked,
          coalesce(sum(total_paise) filter (where status <> 'Cancelled'), 0)::bigint as revenue
        from shipment where company_id = ${company} and created_at >= ${from} group by 1),
      dl as (select ${ist("delivered_at")} as date, count(*)::int as delivered
        from shipment where company_id = ${company} and delivered_at >= ${from} group by 1),
      f as (select ${ist("occurred_at")} as date, count(*)::int as failed
        from shipment_event where company_id = ${company} and status = 'Delivery Failed' and occurred_at >= ${from} group by 1)
      select to_char(d.date, 'YYYY-MM-DD') as date, coalesce(b.booked, 0) as booked, coalesce(dl.delivered, 0) as delivered,
        coalesce(f.failed, 0) as failed, coalesce(b.revenue, 0)::bigint as revenue
      from d left join b using (date) left join dl using (date) left join f using (date) order by d.date`),
    run<{ origin: string; destination: string; value: number; delivered: number; avg_hours: number | null; on_time: number }>(sql`
      select sender_city as origin, receiver_city as destination, count(*)::int as value,
        count(*) filter (where status = 'Delivered')::int as delivered,
        count(*) filter (where status = 'Delivered' and ${ist("delivered_at")} <= expected_delivery_date)::int as on_time,
        (avg(extract(epoch from delivered_at - created_at)) filter (where status = 'Delivered') / 3600)::float as avg_hours
      from shipment where ${inRange} group by 1, 2 order by value desc limit 8`),
    run<{ label: string; value: number }>(sql`select receiver_city as label, count(*)::int as value from shipment where ${inRange} group by 1 order by value desc limit 6`),
    run<{ id: string; tracking_id: string; status: string; receiver_city: string; expected: string; last_event: Date; reason: string }>(sql`
      select s.id, s.tracking_id, s.status, s.receiver_city, to_char(s.expected_delivery_date, 'YYYY-MM-DD') as expected, e.last_event,
        case when s.expected_delivery_date < ${today} then 'Past the expected delivery date'
             when s.status = 'Delivery Failed' then 'Last delivery attempt failed'
             when s.expected_delivery_date = ${today} and s.status <> 'Out for Delivery' then 'Due today and not out for delivery'
             else 'No update for 48 hours' end as reason
      from shipment s
      join (select shipment_id, max(created_at) as last_event from shipment_event where company_id = ${company} group by shipment_id) e on e.shipment_id = s.id
      where s.company_id = ${company} and s.status not in ('Delivered','Returned','Cancelled')
        and (s.expected_delivery_date < ${today} or s.status = 'Delivery Failed'
          or (s.expected_delivery_date = ${today} and s.status <> 'Out for Delivery') or e.last_event < now() - interval '48 hours')
      order by s.expected_delivery_date limit 50`),
    run<{ cod_pending: string; cod_collected: string; cod_open: number }>(sql`
      select coalesce(sum(cod_amount_paise) filter (where ${open}), 0)::bigint as cod_pending,
        coalesce(sum(cod_amount_paise) filter (where status = 'Delivered' and ${ist("delivered_at")} >= ${since}), 0)::bigint as cod_collected,
        count(*) filter (where cod_amount_paise > 0 and ${open})::int as cod_open
      from shipment where company_id = ${company}`),
    run<{ name: string; city: string; capacity: number; parcels: number; scans: number }>(sql`
      select h.name, h.city, h.capacity,
        (select count(*) from shipment s where s.current_hub_id = h.id)::int as parcels,
        (select count(*) from scan_log l where l.hub_id = h.id and l.result = 'ok' and ${ist("l.created_at")} >= ${since})::int as scans
      from hub h where h.company_id = ${company} order by h.name`),
    run<{ open: number; overdue: number; resolved: number }>(sql`
      select count(*) filter (where status <> 'Resolved')::int as open,
        count(*) filter (where status <> 'Resolved' and due_at < now())::int as overdue,
        count(*) filter (where status = 'Resolved' and ${ist("resolved_at")} >= ${since})::int as resolved
      from exception_case where company_id = ${company}`),
    driversWithStats(company),
    run<{ tracking_id: string; message: string; actor_name: string | null; status: string | null; occurred_at: Date }>(sql`
      select s.tracking_id, e.message, e.actor_name, e.status, e.occurred_at
      from shipment_event e join shipment s on s.id = e.shipment_id
      where e.company_id = ${company} order by e.created_at desc limit 8`),
  ]);

  const t = totals[0];
  return {
    days,
    totals: {
      booked: t.booked, delivered: t.delivered, open: t.open, failed: t.failed,
      revenuePaise: Number(t.revenue),
      onTimePct: t.delivered ? Math.round((t.on_time / t.delivered) * 1000) / 10 : null,
      avgDeliveryHours: t.avg_hours === null ? null : Math.round(t.avg_hours * 10) / 10,
    },
    byStatus,
    byService: byService.map((s) => ({ ...s, revenue: Number(s.revenue) })),
    daily: daily.map((d) => ({ ...d, revenue: Number(d.revenue) })),
    lanes: lanes.map((l) => ({
      origin: l.origin, destination: l.destination, value: l.value,
      onTimePct: l.delivered ? Math.round((l.on_time / l.delivered) * 100) : null,
      avgHours: l.avg_hours === null ? null : Math.round(l.avg_hours * 10) / 10,
    })),
    cities,
    atRisk: risk.map((r) => ({ id: r.id, trackingId: r.tracking_id, status: r.status, city: r.receiver_city, expected: r.expected, lastEvent: r.last_event, reason: r.reason })),
    cod: { pendingPaise: Number(money[0].cod_pending), collectedPaise: Number(money[0].cod_collected), openCount: money[0].cod_open },
    hubs,
    exceptions: exceptions[0],
    drivers: drivers.map((d) => ({ id: d.id, name: d.name, status: d.status, delivered: d.delivered, failed: d.failed, onTimePct: d.onTimePct, stops: d.load.stops, maxStops: d.maxStops })),
    activity: events.map((e) => ({ trackingId: e.tracking_id, message: e.message, actor: e.actor_name, status: e.status, at: e.occurred_at })),
  };
});
