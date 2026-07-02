"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";

// Centro de Venezuela por defecto, hasta que el usuario haga click.
const CENTRO_VENEZUELA: [number, number] = [8.0, -66.0];

const pinIcon = L.divIcon({
  className: "",
  html: '<div style="width:22px;height:22px;border-radius:9999px;background:#dc2626;border:3px solid white;box-shadow:0 1px 4px rgba(0,0,0,.5)"></div>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

function ManejadorClick({
  onSeleccionar,
}: {
  onSeleccionar: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      onSeleccionar(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function MapaSeleccionUbicacion({
  lat,
  lng,
  onSeleccionar,
}: {
  lat: number | null;
  lng: number | null;
  onSeleccionar: (lat: number, lng: number) => void;
}) {
  return (
    <MapContainer
      center={lat != null && lng != null ? [lat, lng] : CENTRO_VENEZUELA}
      zoom={lat != null ? 15 : 6}
      scrollWheelZoom
      className="h-72 w-full rounded-lg"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ManejadorClick onSeleccionar={onSeleccionar} />
      {lat != null && lng != null && (
        <Marker position={[lat, lng]} icon={pinIcon} />
      )}
    </MapContainer>
  );
}
