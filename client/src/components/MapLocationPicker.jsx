import { CircleMarker, MapContainer, TileLayer, useMapEvents } from 'react-leaflet';

const AHMEDABAD_CENTER = {
  latitude: 23.0225,
  longitude: 72.5714,
};

const MapClickHandler = ({ onSelectLocation }) => {
  useMapEvents({
    click(event) {
      onSelectLocation({
        latitude: event.latlng.lat,
        longitude: event.latlng.lng,
      });
    },
  });

  return null;
};

const MapLocationPicker = ({
  selectedLocation,
  onSelectLocation,
  heightClassName = 'h-64',
}) => {
  const center = selectedLocation || AHMEDABAD_CENTER;

  return (
    <div className={`card-soft overflow-hidden ${heightClassName}`}>
      <MapContainer center={[center.latitude, center.longitude]} zoom={13} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClickHandler onSelectLocation={onSelectLocation} />

        {selectedLocation && (
          <CircleMarker
            center={[selectedLocation.latitude, selectedLocation.longitude]}
            radius={10}
            pathOptions={{ color: '#1D4ED8', fillColor: '#1D4ED8', fillOpacity: 0.35 }}
          />
        )}
      </MapContainer>
    </div>
  );
};

export default MapLocationPicker;
