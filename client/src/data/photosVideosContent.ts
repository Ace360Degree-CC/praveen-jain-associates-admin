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
});
