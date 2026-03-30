import { useMemo, useRef, useState } from 'react';
import { resolveImageUrl } from '../utils/media.js';

const SWIPE_THRESHOLD = 100;

const SwipeCard = ({ pet, onSwipe }) => {
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const startXRef = useRef(0);

  const direction = useMemo(() => {
    if (dragX > 25) {
      return 'LIKE';
    }
    if (dragX < -25) {
      return 'PASS';
    }
    return null;
  }, [dragX]);

  const handleStart = (x) => {
    startXRef.current = x;
    setIsDragging(true);
  };

  const handleMove = (x) => {
    if (!isDragging) {
      return;
    }

    const delta = x - startXRef.current;
    setDragX(delta);
  };

  const completeSwipe = (type) => {
    const exitX = type === 'LIKE' ? 600 : -600;

    setIsLeaving(true);
    setDragX(exitX);

    setTimeout(() => {
      onSwipe(type, pet);
      setDragX(0);
      setIsLeaving(false);
    }, 220);
  };

  const handleEnd = () => {
    setIsDragging(false);

    if (Math.abs(dragX) > SWIPE_THRESHOLD) {
      completeSwipe(dragX > 0 ? 'LIKE' : 'PASS');
      return;
    }

    setDragX(0);
  };

  const swipeStyle = {
    transform: `translateX(${dragX}px) rotate(${dragX / 16}deg)`,
    transition: isDragging ? 'none' : 'all 0.25s ease',
  };

  return (
    <article
      className="card-soft relative overflow-hidden"
      style={swipeStyle}
      onMouseDown={(event) => handleStart(event.clientX)}
      onMouseMove={(event) => handleMove(event.clientX)}
      onMouseUp={handleEnd}
      onMouseLeave={handleEnd}
      onTouchStart={(event) => handleStart(event.touches[0].clientX)}
      onTouchMove={(event) => handleMove(event.touches[0].clientX)}
      onTouchEnd={handleEnd}
    >
      {direction && (
        <div
          className={`absolute left-4 top-4 z-10 rounded-full px-3 py-1 text-xs font-extrabold tracking-wide ${
            direction === 'LIKE' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
          }`}
        >
          {direction}
        </div>
      )}

      <div className="h-[420px] w-full bg-orange-50">
        <img
          src={resolveImageUrl(
            pet.photo_url,
            'https://placehold.co/800x1000/FED7AA/9A3412?text=Pawnder',
          )}
          alt={pet.name}
          className="h-full w-full object-cover"
        />
      </div>

      <div className="space-y-1 p-4">
        <div className="flex items-end justify-between gap-3">
          <h3 className="font-heading text-3xl font-bold text-orange-800">
            {pet.name}, {pet.age}
          </h3>
          {pet.distance_km !== undefined && (
            <span className="rounded-full bg-orange-100 px-2 py-1 text-xs font-semibold text-orange-700">
              {Number(pet.distance_km).toFixed(1)} km
            </span>
          )}
        </div>
        <p className="text-sm font-semibold text-orange-600">{pet.breed}</p>
        <p className="text-sm text-orange-500">{pet.bio || 'Ready for fetch, walks, and new friends.'}</p>
      </div>

      {isLeaving && <div className="pointer-events-none absolute inset-0 bg-white/10" />}
    </article>
  );
};

export default SwipeCard;
