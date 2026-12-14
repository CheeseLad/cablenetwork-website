import React, { useState, useEffect, useCallback } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faDownload } from "@fortawesome/free-solid-svg-icons";
import PageHeader from "./PageHeader";
import { DISCORD_INVITE_URL } from "../config/siteConfig";

const galleryImageIds = [
  "1",
  "3",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "11",
  "12",
  "15",
  "22",
  "23",
  "24",
  "25",
  "26",
  "29",
  "31",
  "36",
  "100",
];

const getThumbnailSrc = (id) => `/gallery/thumbs/${id}.webp`;
const getFullImageSrc = (id) => `/gallery/${id}.png`;

const Gallery = () => {
  const [selectedIndex, setSelectedIndex] = useState(null);

  const closeLightbox = useCallback(() => setSelectedIndex(null), []);
  const showPrevious = useCallback(() => {
    setSelectedIndex((prev) =>
      prev === null ? null : (prev - 1 + galleryImageIds.length) % galleryImageIds.length
    );
  }, []);
  const showNext = useCallback(() => {
    setSelectedIndex((prev) =>
      prev === null ? null : (prev + 1) % galleryImageIds.length
    );
  }, []);

  useEffect(() => {
    if (selectedIndex === null) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") closeLightbox();
      else if (event.key === "ArrowLeft") showPrevious();
      else if (event.key === "ArrowRight") showNext();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedIndex, closeLightbox, showPrevious, showNext]);

  const selectedImage = selectedIndex !== null ? galleryImageIds[selectedIndex] : null;

  return (
    <div className="bg-white dark:bg-[#09090b] py-8 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4">
        <PageHeader title="Server Gallery">
          Want to see your photos featured? Contact us on our{' '}
          <a
            href={DISCORD_INVITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-green-500 hover:underline"
          >
            Discord
          </a>
          !
        </PageHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {galleryImageIds.map((id, index) => (
            <button
              key={id}
              type="button"
              onClick={() => setSelectedIndex(index)}
              className="group cursor-pointer overflow-hidden rounded-lg shadow-lg border-2 border-border hover:border-green-500 dark:hover:border-green-500 bg-gray-100 dark:bg-[#131316] hover:shadow-xl transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <img
                src={getThumbnailSrc(id)}
                alt={`Server gallery screenshot ${index + 1}`}
                loading="lazy"
                decoding="async"
                className="w-full aspect-video object-cover group-hover:scale-105 transition-transform duration-200"
              />
            </button>
          ))}
        </div>
      </div>

      {selectedImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={closeLightbox}
          role="dialog"
          aria-modal="true"
          aria-label={`Server gallery screenshot ${selectedIndex + 1} of ${galleryImageIds.length}`}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              closeLightbox();
            }}
            aria-label="Close gallery lightbox"
            className="cursor-pointer fixed top-4 right-4 z-10 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white text-2xl leading-none flex items-center justify-center transition-colors focus:outline-none"
          >
            &times;
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              showPrevious();
            }}
            aria-label="Previous image"
            className="cursor-pointer fixed left-4 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 text-white text-3xl leading-none flex items-center justify-center transition-colors focus:outline-none"
          >
            &#8249;
          </button>

          <img
            key={selectedImage}
            src={getFullImageSrc(selectedImage)}
            alt={`Full size server gallery screenshot ${selectedIndex + 1}`}
            className="max-h-[88vh] max-w-[88vw] shadow-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              showNext();
            }}
            aria-label="Next image"
            className="cursor-pointer fixed right-4 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 text-white text-3xl leading-none flex items-center justify-center transition-colors focus:outline-none"
          >
            &#8250;
          </button>

          <div
            className="fixed bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3 py-1 rounded-full bg-black/60 text-white text-sm font-medium">
              {selectedIndex + 1} / {galleryImageIds.length}
            </div>
            <a
              href={getFullImageSrc(selectedImage)}
              download={`gallery-${selectedImage}.png`}
              aria-label="Download full-quality image"
              title="Download PNG"
              className="w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-colors focus:outline-none"
            >
              <FontAwesomeIcon icon={faDownload} className="text-xs" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

export default Gallery;
