"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import type { Centro, Necesidad } from "@/types/database";

const CENTRO_VENEZUELA: [number, number] = [8.0, -66.0];

function crearIcono(color: string) {
  return L.divIcon({
    className: "",
    html: `<div style="width:22px;height:22px;border-radius:9999px;background:${color};border:3px solid white;box-shadow:0 1px 4px rgba(0,0,0,.5)"></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

// Color del marcador según la urgencia más alta que tenga el centro, para
// que el mapa también destaque visualmente quién necesita ayuda ya.
const ICONO_ALTA = crearIcono("#dc2626");
const ICONO_MEDIA = crearIcono("#fb923c");
const ICONO_NEUTRO = crearIcono("#6b7280");

// Ícono distinto (halo azul) para la ubicación del usuario, para que nunca
// se confunda con un centro en el mapa.
const ICONO_USUARIO = L.divIcon({
  className: "",
  html: `<div style="width:16px;height:16px;border-radius:9999px;background:#2563eb;border:3px solid white;box-shadow:0 0 0 5px rgba(37,99,235,0.35),0 1px 4px rgba(0,0,0,.5)"></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

function AjustarVista({
  puntos,
  ubicacionUsuario,
}: {
  puntos: [number, number][];
  ubicacionUsuario: { lat: number; lng: number } | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (ubicacionUsuario) {
      map.setView([ubicacionUsuario.lat, ubicacionUsuario.lng], 14);
      return;
    }
    if (puntos.length === 0) return;
    if (puntos.length === 1) {
      map.setView(puntos[0], 14);
    } else {
      map.fitBounds(puntos, { padding: [40, 40] });
    }
  }, [puntos, ubicacionUsuario, map]);

  return null;
}

export default function MapaDirectorio({
  centros,
  necesidadesPorCentro,
  ubicacionUsuario = null,
}: {
  centros: Centro[];
  necesidadesPorCentro: Map<string, Necesidad[]>;
  ubicacionUsuario?: { lat: number; lng: number } | null;
}) {
  const centrosConUbicacion = centros.filter(
    (c): c is Centro & { lat: number; lng: number } => c.lat != null && c.lng != null,
  );
  const puntos: [number, number][] = centrosConUbicacion.map((c) => [c.lat, c.lng]);

  return (
    <MapContainer
      center={CENTRO_VENEZUELA}
      zoom={6}
      scrollWheelZoom
      className="h-full w-full rounded-lg"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <AjustarVista puntos={puntos} ubicacionUsuario={ubicacionUsuario} />
      {ubicacionUsuario && (
        <Marker position={[ubicacionUsuario.lat, ubicacionUsuario.lng]} icon={ICONO_USUARIO}>
          <Popup>Tu ubicación</Popup>
        </Marker>
      )}
      {centrosConUbicacion.map((c) => {
        const necesidades = necesidadesPorCentro.get(c.id) ?? [];
        const tieneAlta = necesidades.some((n) => n.urgencia === "alta");
        const tieneMedia = necesidades.some((n) => n.urgencia === "media");
        const icono = tieneAlta ? ICONO_ALTA : tieneMedia ? ICONO_MEDIA : ICONO_NEUTRO;

        return (
          <Marker key={c.id} position={[c.lat, c.lng]} icon={icono}>
            <Popup>
              <strong>{c.nombre}</strong>
              <br />
              {c.direccion}
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
