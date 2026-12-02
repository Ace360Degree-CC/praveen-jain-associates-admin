export const PHOTOS_VIDEOS_BLOCK_ID = 'photos-videos-content';
export const PHOTOS_VIDEOS_BLOCK_TYPE = 'photosVideos';

export const createSamplePhotosVideos = () => ({
  id: 'photos-videos',
  title: 'Photos & Videos',
  slug: 'photos-videos',
  meta_title: 'Photos & Videos - Praveen J & Associates',
  meta_description: 'Photos and videos from Praveen J & Associates.',
  status: 'draft',
  template: 'photos-videos',
  blocks_json: [{
    id: PHOTOS_VIDEOS_BLOCK_ID,
    type: PHOTOS_VIDEOS_BLOCK_TYPE,
    visibility: true,
    order: 0,
    data: {
      heading: 'Photos & Videos',
      description: 'Meet our founder, our team, and our office.',
      items: []
    }
  }],
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString()
});
