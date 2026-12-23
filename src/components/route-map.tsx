import { cityCoords } from "@/lib/data";

export type Waypoint = { city: string; label: string };

type EventLike = { type: string; location: string | null };

/** Origin, the hubs the parcel has actually been scanned at, then the destination. */
export function journeyPoints(
  s: { senderCity: string; receiverCity: string; status: string; currentHubName?: string | null },
  events: EventLike[],
) {
  const hubs = events.filter((e) => e.type === "scan" || (e.type === "status" && e.location?.includes(",")))
    .map((e) => e.location).filter((l): l is string => !!l && l.includes(","))
    .map((l) => ({ city: l.slice(l.lastIndexOf(",") + 1).trim(), label: l.slice(0, l.lastIndexOf(",")) }))
    .filter((p, i, list) => i === 0 || p.label !== list[i - 1].label);
  const stops: Waypoint[] = [{ city: s.senderCity, label: "Pickup" }, ...hubs, { city: s.receiverCity, label: "Delivery" }];
  const atDestination = ["Delivered", "Out for Delivery", "Delivery Failed"].includes(s.status);
  const at = atDestination ? stops.length - 1 : ["Booked", "Picked Up", "Returned", "Cancelled"].includes(s.status) ? 0 : hubs.length;

  // One marker per place: a hub in the pickup or delivery city shares that city's dot.
  const points: Waypoint[] = [];
  let current = 0;
  stops.forEach((stop, i) => {
    if (points[points.length - 1]?.city.toLowerCase() !== stop.city.toLowerCase()) points.push(stop);
    if (i === at) current = points.length - 1;
  });
  // A delivery within one city still needs a start and an end.
  if (points.length === 1) return { points: [stops[0], stops[stops.length - 1]], current: atDestination ? 1 : 0 };
  return { points, current };
}

/** A schematic drawn from city positions. It is not a live GPS map. */
export function RouteMap({ points, current, moving }: { points: Waypoint[]; current: number; moving?: boolean }) {
  const coords = points.map((p) => cityCoords(p.city));
  const known = coords.filter((c): c is NonNullable<typeof c> => !!c);
  const W = 100, H = 52, pad = 11;
  const lats = known.map((c) => c.lat), lons = known.map((c) => c.lon);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats), minLon = Math.min(...lons), maxLon = Math.max(...lons);
  const k = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180);
  const spanX = (maxLon - minLon) * k, spanY = maxLat - minLat;
  // Fall back to a straight line when positions are unknown or all in one place.
  const geographic = known.length === points.length && Math.max(spanX, spanY) > 0.3;
  const scale = geographic ? Math.min((W - 2 * pad) / Math.max(spanX, 0.001), (H - 2 * pad) / Math.max(spanY, 0.001)) : 0;
  const at = points.map((_, i) => {
    if (!geographic) return [pad + (i * (W - 2 * pad)) / Math.max(1, points.length - 1), H / 2] as const;
    const { lat, lon } = coords[i]!;
    return [W / 2 + ((lon - (minLon + maxLon) / 2) * k) * scale, H / 2 - (lat - (minLat + maxLat) / 2) * scale] as const;
  });
  const path = (list: (readonly [number, number])[]) => list.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`).join(" ");

  return (
    <div>
      <div className="bg-[#F3ECE0]">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-h-[340px]" role="img" aria-label={`Route from ${points[0].city} to ${points[points.length - 1].city}`}>
          <defs><pattern id="route-grid" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M 6 0 L 0 0 0 6" fill="none" stroke="#E4D7C5" strokeWidth="0.2" /></pattern></defs>
          <rect width={W} height={H} fill="url(#route-grid)" />
          <path d={path(at)} fill="none" stroke="#B8757D" strokeWidth="0.6" strokeDasharray="1.6 1.2" />
          {current > 0 && <path d={path(at.slice(0, current + 1))} fill="none" stroke="#641E2B" strokeWidth="0.9" />}
          {at.map(([x, y], i) => (
            <g key={i}>
              {i === current && <circle cx={x} cy={y} r="3" fill="#641E2B" opacity="0.18" className={moving ? "pulse-dot" : undefined} />}
              <circle cx={x} cy={y} r={i === 0 || i === points.length - 1 ? 1.5 : 1.1} fill={i <= current ? "#641E2B" : "#FFFDF8"} stroke="#641E2B" strokeWidth="0.5" />
              {(i === 0 || i === points.length - 1 || i === current || points.length <= 4) && (
                <text x={x} y={y + (i % 2 ? -3 : 5)} textAnchor="middle" fontSize="2.6" fontWeight="700" fill="#302421">{points[i].city}</text>
              )}
            </g>
          ))}
        </svg>
      </div>
      <p className="px-4 py-2 text-[11px] text-[#81736D] border-t border-[#E8DED0]">Route schematic from city positions and hub scans. It isn&apos;t a live GPS map.</p>
    </div>
  );
}
