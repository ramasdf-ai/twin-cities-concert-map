"use client";

import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer, Tooltip, useMap } from "react-leaflet";
import type { VenueGroup } from "./ConcertApp";

const CENTER: [number, number] = [44.965, -93.2];

function FlyTo({ groups, selected }: { groups: VenueGroup[]; selected: string | null }) {
  const map = useMap();
  useEffect(() => {
    const g = groups.find((g) => g.key === selected);
    if (g?.venue.lat != null) map.flyTo([g.venue.lat, g.venue.lng!], Math.max(map.getZoom(), 14), { duration: 0.6 });
  }, [selected, groups, map]);
  return null;
}

export default function EventMap({
  groups,
  selected,
  onSelect,
}: {
  groups: VenueGroup[];
  selected: string | null;
  onSelect: (key: string) => void;
}) {
  return (
    <MapContainer center={CENTER} zoom={12} style={{ height: "100%", width: "100%" }} scrollWheelZoom>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FlyTo groups={groups} selected={selected} />
      {groups
        .filter((g) => g.venue.lat != null)
        .map((g) => (
          <CircleMarker
            key={g.key}
            center={[g.venue.lat!, g.venue.lng!]}
            radius={6 + Math.min(g.events.length, 6) * 1.5}
            pathOptions={{
              color: selected === g.key ? "#111" : "#b3001b",
              weight: selected === g.key ? 3 : 1,
              fillColor: "#e0142f",
              fillOpacity: 0.75,
            }}
            eventHandlers={{ click: () => onSelect(g.key) }}
          >
            <Tooltip>{g.venue.name} · {g.events.length}</Tooltip>
            <Popup>
              <strong>{g.venue.name}</strong>
              <ul style={{ margin: "4px 0 0", paddingLeft: 16 }}>
                {g.events.map((e) => (
                  <li key={e.id}>{e.url ? <a href={e.url} target="_blank" rel="noopener noreferrer">{e.title}</a> : e.title}</li>
                ))}
              </ul>
            </Popup>
          </CircleMarker>
        ))}
    </MapContainer>
  );
}
