import { useMemo, useRef, useState } from 'react';
import { resolveImageUrl } from '../utils/media.js';

const HORIZONTAL_THRESHOLD = 95;
const VERTICAL_THRESHOLD = 95;

const PetSwipeCard = ({ pet, onSwipe, onOpenProfile, disabled = false }) => {
  const [dragX, setDragX] = useState(0);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);

  const startRef = useRef({ x: 0, y: 0 });

  const swipeHint = useMemo(() => {
    if (dragY < -35 && Math.abs(dragY) > Math.abs(dragX)) {
      return 'PROFILE';
    }

    if (dragX > 35) {
      return 'LIKE';
    }

    if (dragX < -35) {
      return 'PASS';
    }

    return null;
  }, [dragX, dragY]);

  const onStart = (x, y) => {
    if (disabled) {
      return;
    }

    startRef.current = { x, y };
    setDragging(true);
  };

  const onMove = (x, y) => {
    if (!dragging || disabled) {
      return;
    }

    setDragX(x - startRef.current.x);
    setDragY(y - startRef.current.y);
  };

  const resetCard = () => {
    setDragX(0);
    setDragY(0);
    setDragging(false);
  };

  const completeAction = (type) => {
    if (type === 'UP') {
      onOpenProfile?.(pet);
      resetCard();
      return;
    }

    const outX = type === 'LIKE' ? 620 : -620;
    setDragX(outX);

    setTimeout(() => {
      onSwipe?.(type, pet);
      resetCard();
    }, 170);
  };

  const onEnd = () => {
    if (!dragging || disabled) {
      return;
    }

    setDragging(false);

    if (dragY < -VERTICAL_THRESHOLD && Math.abs(dragY) > Math.abs(dragX)) {
      completeAction('UP');
      return;
    }

    if (Math.abs(dragX) > HORIZONTAL_THRESHOLD) {
      completeAction(dragX > 0 ? 'LIKE' : 'PASS');
      return;
    }

    setDragX(0);
    setDragY(0);
  };

  const style = {
    transform: `translateX(${dragX}px) translateY(${dragY}px) rotate(${dragX / 18}deg)`,
    transition: dragging ? 'none' : 'all 0.25s ease',
  };

  return (
    <article
      className="card-soft relative overflow-hidden"
      style={style}
      onMouseDown={(event) => onStart(event.clientX, event.clientY)}
      onMouseMove={(event) => onMove(event.clientX, event.clientY)}
      onMouseUp={onEnd}
      onMouseLeave={onEnd}
      onTouchStart={(event) => onStart(event.touches[0].clientX, event.touches[0].clientY)}
      onTouchMove={(event) => onMove(event.touches[0].clientX, event.touches[0].clientY)}
      onTouchEnd={onEnd}
    >
      {swipeHint && (
        <div className="absolute left-4 top-4 z-10 rounded-full bg-white/90 px-3 py-1 text-xs font-extrabold tracking-wide text-primary">
          {swipeHint}
        </div>
      )}

      <div className="h-[430px] w-full bg-slate-100">
        <img
          src={resolveImageUrl(pet.photo_url, 'https://placehold.co/800x1000/e2e8f0/1e293b?text=Pawnder')}
          alt={pet.name}
          className="h-full w-full object-cover"
        />
      </div>

      <div className="space-y-1 p-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-heading text-3xl font-bold text-slateink">
            {pet.name}, {pet.age}
          </h3>
          <span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-primary">
            {pet.distance_km !== undefined ? `${Number(pet.distance_km).toFixed(1)} km` : 'Nearby'}
          </span>
        </div>

        <p className="text-sm font-semibold text-slate-700">{pet.breed}</p>
        <p className="text-sm text-slate-500">{pet.bio || 'Playful, social, and walk-ready.'}</p>
      </div>

      <div className="grid grid-cols-3 gap-2 px-4 pb-4">
        <button type="button" onClick={() => completeAction('PASS')} className="btn-secondary py-2 text-sm" disabled={disabled}>
          Pass
        </button>
        <button
          type="button"
          onClick={() => completeAction('UP')}
          className="rounded-2xl bg-slate-100 py-2 text-sm font-semibold text-slateink"
          disabled={disabled}
        >
          Profile
        </button>
        <button type="button" onClick={() => completeAction('LIKE')} className="btn-primary py-2 text-sm" disabled={disabled}>
          Like
        </button>
      </div>
    </article>
  );
};

export default PetSwipeCard;
