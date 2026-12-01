import React, { useState } from "react";

const galleryImages = [
  "1.png",
  "3.png",
  "5.png",
  "6.png",
  "7.png",
  "8.png",
  "9.png",
  "10.png",
  "11.png",
  "12.png",
  "15.png",
  "22.png",
  "23.png",
  "24.png",
  "25.png",
  "26.png",
  "29.png",
  "31.png",
  "36.png",
  "100.png",
];

const Gallery = () => {
  const [selectedImage, setSelectedImage] = useState(null);

  return (
    <div className="bg-white dark:bg-[#09090b] py-10 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-green-500 mb-2">Server Gallery</h1>
          <p className="text-xl text-gray-600 dark:text-[#a1a1aa]">Want to see your photos featured? Contact us on our <a href="https://discord.gg/cable-network-702877615136178326" target="_blank" rel="noopener noreferrer" className="text-green-500 hover:underline">Discord</a>!</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {galleryImages.map((file, index) => (
            <button
              key={file}
              type="button"
              onClick={() => setSelectedImage(file)}
              className="group cursor-pointer overflow-hidden rounded-lg shadow-lg border-2 border-transparent dark:border-[#27272a] hover:border-green-500 dark:hover:border-green-500 bg-gray-100 dark:bg-[#131316] hover:shadow-xl transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <img
                src={`/gallery/${file}`}
                alt={`Server gallery screenshot ${index + 1}`}
                loading="lazy"
                className="w-full aspect-video object-cover group-hover:scale-105 transition-transform duration-200"
              />
            </button>
          ))}
        </div>
      </div>

      {selectedImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setSelectedImage(null)}
          role="dialog"
          aria-modal="true"
        >
          <img
            src={`/gallery/${selectedImage}`}
            alt="Full size server gallery screenshot"
            className="max-h-[90vh] max-w-[90vw] rounded-lg shadow-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};

export default Gallery;
