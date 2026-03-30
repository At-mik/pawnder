import { useEffect, useState } from 'react';

const useGeolocation = () => {
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser.');
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setLoading(false);
      },
      (geoError) => {
        if (geoError?.code === 1) {
          setError('Location access denied. Please enable location services.');
        } else {
          setError(geoError.message || 'Unable to get your location.');
        }
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
      },
    );
  }, []);

  return { location, loading, error };
};

export default useGeolocation;
