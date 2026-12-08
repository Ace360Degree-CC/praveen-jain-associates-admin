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
      items: [
        {
          id: 'founder-photo',
          kind: 'photo',
          title: 'CA Praveen Jain',
          caption: 'Founder & Lead Consultant',
          src: '/cms-media/capraveenjain.webp',
          altText: 'CA Praveen Jain'
        },
        {
          id: 'team-photo',
          kind: 'photo',
          title: 'Our Team',
          caption: 'Our team of professionals at work.',
          src: '/cms-media/staff.webp',
          altText: 'Praveen J & Associates team in the office'
        },
        {
          id: 'office-photo',
          kind: 'photo',
          title: 'Our Office',
          caption: 'Visit us at our Mumbai office.',
          src: '/cms-media/outsideoffice.webp',
          altText: 'Praveen J & Associates office'
        },
        {
          id: 'firm-intro-video',
          kind: 'video',
          title: 'Firm Introduction',
          caption: 'Watch the introduction video from our homepage.',
          src: 'https://www.youtube.com/embed/bpllR6l2A5s?si=EOZ4d4GvSjsPz4yj',
          altText: ''
        }
      ]
    }
  }],
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString()
});
