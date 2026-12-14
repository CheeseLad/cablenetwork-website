export const galleryImageIds = [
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
  "101",
  "102",
  "103",
  "104",
];

export const getGalleryThumbnailSrc = (id) => `/gallery/thumbs/${id}.webp`;
export const getGalleryFullImageSrc = (id) => `/gallery/${id}.png`;

export const getRandomGalleryThumbnails = (count) => {
  const shuffled = [...galleryImageIds];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, count).map(getGalleryThumbnailSrc);
};
