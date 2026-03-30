import { useEffect, useRef } from 'react';
import { pingLocation } from '../services/locationService.js';

const useLocationPing = ({ latitude, longitude, actorPetId }) => {
  const pingInFlightRef = useRef(false);

  useEffect(() => {
    if (!latitude || !longitude || !actorPetId) {
      return undefined;
    }

    let stopped = false;

    const sendPing = async () => {
      if (stopped || pingInFlightRef.current) {
        return;
      }

      pingInFlightRef.current = true;

      try {
        await pingLocation({ latitude, longitude, actorPetId });
      } catch (error) {
        // Silent by design: pings should not interrupt the main UX.
      } finally {
        pingInFlightRef.current = false;
      }
    };

    sendPing();
    const intervalId = setInterval(sendPing, 60000);

    return () => {
      stopped = true;
      clearInterval(intervalId);
    };
  }, [latitude, longitude, actorPetId]);
};

export default useLocationPing;
