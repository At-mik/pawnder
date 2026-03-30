import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import { fetchMyPets } from '../services/petService.js';

const ACTIVE_PET_KEY = 'pawnder_active_pet';

const PetContext = createContext(null);

export const PetProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [pets, setPets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activePetId, setActivePetId] = useState(localStorage.getItem(ACTIVE_PET_KEY));

  const refreshPets = async () => {
    if (!isAuthenticated) {
      setPets([]);
      return;
    }

    setLoading(true);

    try {
      const response = await fetchMyPets();
      const nextPets = response.pets || [];
      setPets(nextPets);

      if (!nextPets.length) {
        localStorage.removeItem(ACTIVE_PET_KEY);
        setActivePetId(null);
        return;
      }

      const activeStillExists = nextPets.some((pet) => String(pet.id) === String(activePetId));
      if (!activeStillExists) {
        const defaultPetId = String(nextPets[0].id);
        localStorage.setItem(ACTIVE_PET_KEY, defaultPetId);
        setActivePetId(defaultPetId);
      }
    } catch (error) {
      setPets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      setPets([]);
      setActivePetId(null);
      localStorage.removeItem(ACTIVE_PET_KEY);
      return;
    }

    refreshPets();
  }, [isAuthenticated]);

  const setActivePet = (petId) => {
    if (!petId) {
      localStorage.removeItem(ACTIVE_PET_KEY);
      setActivePetId(null);
      return;
    }

    localStorage.setItem(ACTIVE_PET_KEY, String(petId));
    setActivePetId(String(petId));
  };

  const activePet = pets.find((pet) => String(pet.id) === String(activePetId)) || pets[0] || null;

  const value = useMemo(
    () => ({
      pets,
      loading,
      activePet,
      activePetId,
      setActivePet,
      refreshPets,
    }),
    [pets, loading, activePet, activePetId],
  );

  return <PetContext.Provider value={value}>{children}</PetContext.Provider>;
};

export const usePet = () => {
  const context = useContext(PetContext);

  if (!context) {
    throw new Error('usePet must be used inside PetProvider');
  }

  return context;
};
