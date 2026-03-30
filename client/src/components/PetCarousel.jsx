import { useState } from 'react';

const PetCarousel = ({ photos }) => {
  const [index, setIndex] = useState(0);

  const normalizedPhotos = photos?.length
    ? photos
    : ['https://placehold.co/1000x1000/e2e8f0/1e293b?text=No+Photo'];

  const next = () => {
    setIndex((prev) => (prev + 1) % normalizedPhotos.length);
  };

  const prev = () => {
    setIndex((prev) => (prev - 1 + normalizedPhotos.length) % normalizedPhotos.length);
  };

  return (
    <div className="card-soft overflow-hidden">
      <div className="relative h-80 w-full bg-slate-100 sm:h-96">
        <img src={normalizedPhotos[index]} alt="Pet" className="h-full w-full object-cover" />

        {normalizedPhotos.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 px-3 py-1 text-sm font-bold text-primary"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={next}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 px-3 py-1 text-sm font-bold text-primary"
            >
              ›
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default PetCarousel;
