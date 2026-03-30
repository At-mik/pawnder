import { useEffect } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';

const blueMarker = L.divIcon({
  html: '<div style="width:16px;height:16px;background:#1D4ED8;border:3px solid white;border-radius:9999px;box-shadow:0 0 0 2px rgba(29,78,216,0.35);"></div>',
  className: '',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const yellowMarker = L.divIcon({
  html: '<div style="width:16px;height:16px;background:#FBBF24;border:3px solid white;border-radius:9999px;box-shadow:0 0 0 2px rgba(251,191,36,0.4);"></div>',
  className: '',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const userIcon = L.divIcon({
  html: '<div style="width:14px;height:14px;background:#0f172a;border:2px solid white;border-radius:9999px;box-shadow:0 0 0 2px rgba(15,23,42,0.25);"></div>',
  className: '',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const serviceIcon = L.divIcon({
  html: '<div style="width:14px;height:14px;background:#0ea5e9;border:3px solid white;border-radius:4px;box-shadow:0 0 0 2px rgba(14,165,233,0.35);"></div>',
  className: '',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const lostAlertIcon = L.divIcon({
  html: '<div style="width:0;height:0;border-left:9px solid transparent;border-right:9px solid transparent;border-bottom:16px solid #ef4444;filter:drop-shadow(0 0 4px rgba(239,68,68,0.55));"></div>',
  className: '',
  iconSize: [18, 18],
  iconAnchor: [9, 15],
});

const RecenterMap = ({ center }) => {
  const map = useMap();

  useEffect(() => {
    map.setView([center.latitude, center.longitude], map.getZoom(), {
      animate: true,
    });
  }, [center.latitude, center.longitude, map]);

  return null;
};

const buildLiveWalkerIcon = (avatarUrl) =>
  L.divIcon({
    html: `
      <div style="width:30px;height:30px;border-radius:9999px;padding:2px;background:linear-gradient(135deg,#FFB200,#FF5E62,#8E54E9,#4F7CFF);box-shadow:0 0 10px rgba(255,178,0,0.35);">
        <div style="width:100%;height:100%;border-radius:9999px;overflow:hidden;background:#0F163A;">
          ${avatarUrl ? `<img src="${avatarUrl}" alt="pet avatar" style="width:100%;height:100%;object-fit:cover;" />` : ''}
        </div>
      </div>
    `,
    className: '',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });

const PetMap = ({
  center,
  pets = [],
  services = [],
  lostAlerts = [],
  liveWalkers = [],
  onSelectPet,
}) => {
  if (!center) {
    return null;
  }

  return (
    <div className="card-soft overflow-hidden">
      <MapContainer center={[center.latitude, center.longitude]} zoom={13} className="h-[360px] w-full">
        <RecenterMap center={center} />

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <Marker position={[center.latitude, center.longitude]} icon={userIcon}>
          <Popup>You are here</Popup>
        </Marker>

        {pets
          .filter((pet) => pet.latitude !== null && pet.longitude !== null)
          .map((pet) => (
            <Marker
              key={pet.id}
              position={[pet.latitude, pet.longitude]}
              icon={pet.marker_type === 'crossed' ? yellowMarker : blueMarker}
              eventHandlers={{
                click: () => onSelectPet?.(pet),
              }}
            >
              <Popup>
                <div className="space-y-1">
                  <p className="font-heading text-lg text-slate-800">{pet.name}</p>
                  <p className="text-xs text-slate-700">{pet.breed}</p>
                  <p className="text-[11px] font-semibold text-blue-600">
                    {pet.marker_type === 'crossed' ? 'Crossed path today' : 'Nearby pet'}
                  </p>
                </div>
              </Popup>
            </Marker>
          ))}

        {services
          .filter((service) => service.latitude !== null && service.longitude !== null)
          .map((service) => (
            <Marker
              key={`service-${service.id}`}
              position={[service.latitude, service.longitude]}
              icon={serviceIcon}
            >
              <Popup>
                <div className="space-y-1">
                  <p className="font-heading text-lg text-slate-800">{service.name}</p>
                  <p className="text-xs text-slate-700">{service.service_type}</p>
                  <p className="text-[11px] text-slate-600">{service.address}</p>
                </div>
              </Popup>
            </Marker>
          ))}

        {lostAlerts
          .filter((alert) => alert.latitude !== null && alert.longitude !== null)
          .map((alert) => (
            <Marker
              key={`alert-${alert.id}`}
              position={[alert.latitude, alert.longitude]}
              icon={lostAlertIcon}
            >
              <Popup>
                <div className="space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-red-600">Lost Dog</p>
                  <p className="font-heading text-lg text-slate-800">{alert.pet_name}</p>
                  <p className="text-xs text-slate-700">{alert.pet_breed}</p>
                  {alert.last_seen_location && (
                    <p className="text-[11px] text-slate-600">Last seen: {alert.last_seen_location}</p>
                  )}
                </div>
              </Popup>
            </Marker>
          ))}

        {liveWalkers
          .filter((walker) => walker.latitude !== null && walker.longitude !== null)
          .map((walker) => (
            <Marker
              key={`live-walker-${walker.pet_id}`}
              position={[walker.latitude, walker.longitude]}
              icon={buildLiveWalkerIcon(walker.avatar_url || walker.photo_url)}
            >
              <Popup>
                <div className="space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-primary">Live Walk</p>
                  <p className="font-heading text-lg text-slate-800">{walker.name || 'Nearby Dog'}</p>
                  {walker.breed && <p className="text-xs text-slate-700">{walker.breed}</p>}
                  {walker.distance_m !== undefined && (
                    <p className="text-[11px] text-slate-600">{Math.round(walker.distance_m)}m away</p>
                  )}
                </div>
              </Popup>
            </Marker>
          ))}
      </MapContainer>
    </div>
  );
};

export default PetMap;
