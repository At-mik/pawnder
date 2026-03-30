import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MapLocationPicker from '../components/MapLocationPicker.jsx';
import { usePet } from '../context/PetContext.jsx';
import { createPet } from '../services/petService.js';

const CreatePet = () => {
  const navigate = useNavigate();
  const { refreshPets, setActivePet } = usePet();

  const [form, setForm] = useState({
    name: '',
    breed: '',
    age: '',
    gender: 'Male',
    bio: '',
    photos: [],
  });
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [locationStatus, setLocationStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const [resolvingLocation, setResolvingLocation] = useState(false);
  const [error, setError] = useState('');

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus('Geolocation is not supported by this browser.');
      return;
    }

    setResolvingLocation(true);
    setLocationStatus('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setSelectedLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setLocationStatus('Current location added.');
        setResolvingLocation(false);
      },
      (geoError) => {
        const deniedMessage =
          geoError?.code === 1
            ? 'Location access denied. Please enable location services.'
            : geoError?.message || 'Unable to get your location.';

        setLocationStatus(deniedMessage);
        setResolvingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
      },
    );
  };

  useEffect(() => {
    useCurrentLocation();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      const payload = new FormData();
      payload.append('name', form.name);
      payload.append('breed', form.breed);
      payload.append('age', form.age);
      payload.append('gender', form.gender);
      payload.append('bio', form.bio);

      if (selectedLocation) {
        payload.append('latitude', selectedLocation.latitude);
        payload.append('longitude', selectedLocation.longitude);
      }

      form.photos.forEach((file) => payload.append('photos', file));

      const response = await createPet(payload);
      await refreshPets();
      setActivePet(response.pet.id);
      navigate(`/pet/${response.pet.id}`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to create pet profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-4">
      <div>
        <h1 className="font-heading text-3xl font-bold text-slateink">Create Pet Passport</h1>
        <p className="text-sm text-slate-500">Create your pet identity to unlock discovery and playdates.</p>
      </div>

      <form onSubmit={handleSubmit} className="card-soft space-y-3 p-4">
        <input
          className="input-field"
          placeholder="Pet name"
          required
          value={form.name}
          onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
        />

        <input
          className="input-field"
          placeholder="Breed"
          required
          value={form.breed}
          onChange={(event) => setForm((prev) => ({ ...prev, breed: event.target.value }))}
        />

        <div className="grid grid-cols-2 gap-3">
          <input
            className="input-field"
            type="number"
            min="0"
            placeholder="Age"
            required
            value={form.age}
            onChange={(event) => setForm((prev) => ({ ...prev, age: event.target.value }))}
          />

          <select
            className="input-field"
            value={form.gender}
            onChange={(event) => setForm((prev) => ({ ...prev, gender: event.target.value }))}
          >
            <option>Male</option>
            <option>Female</option>
            <option>Other</option>
          </select>
        </div>

        <textarea
          className="input-field min-h-24"
          placeholder="Bio"
          value={form.bio}
          onChange={(event) => setForm((prev) => ({ ...prev, bio: event.target.value }))}
        />

        <div className="rounded-2xl bg-slate-50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Location</p>
          <button
            type="button"
            className="btn-secondary mt-2 w-full"
            onClick={useCurrentLocation}
            disabled={resolvingLocation}
          >
            {resolvingLocation ? 'Fetching location...' : 'Use my current location'}
          </button>

          {locationStatus && (
            <p className="mt-2 text-xs font-semibold text-slate-600">{locationStatus}</p>
          )}

          {selectedLocation && (
            <p className="mt-2 text-xs text-slate-500">
              Selected: {selectedLocation.latitude.toFixed(5)}, {selectedLocation.longitude.toFixed(5)}
            </p>
          )}
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Or pick location on map
          </p>
          <MapLocationPicker
            selectedLocation={selectedLocation}
            onSelectLocation={setSelectedLocation}
            heightClassName="h-56"
          />
        </div>

        <input
          type="file"
          multiple
          accept="image/*"
          className="input-field"
          onChange={(event) => setForm((prev) => ({ ...prev, photos: Array.from(event.target.files || []) }))}
        />

        {error && <p className="text-sm font-semibold text-red-500">{error}</p>}

        <button className="btn-primary w-full" type="submit" disabled={saving}>
          {saving ? 'Saving passport...' : 'Create pet passport'}
        </button>
      </form>
    </section>
  );
};

export default CreatePet;
