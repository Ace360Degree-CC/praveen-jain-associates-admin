export interface PhotosVideosItem {
  id: string;
  kind: 'photo' | 'video';
  title: string;
  caption: string;
  src: string;
  altText: string;
}

export interface PhotosVideosContent {
  heading: string;
  description: string;
  items: PhotosVideosItem[];
}

export const createDefaultPhotosVideosContent = (): PhotosVideosContent => ({
  heading: 'Photos & Videos',
  description: 'Meet our founder, our team, and our office.',
  items: []
});
