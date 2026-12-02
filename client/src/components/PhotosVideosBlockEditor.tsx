import React from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import type { PhotosVideosContent } from '../data/photosVideosContent';

interface PhotosVideosBlockEditorProps {
  data: PhotosVideosContent;
  onChange: (data: PhotosVideosContent) => void;
}

export const PhotosVideosBlockEditor: React.FC<PhotosVideosBlockEditorProps> = ({ data, onChange }) => {
  const updateItem = (index: number, patch: Partial<PhotosVideosContent['items'][number]>) => {
    onChange({
      ...data,
      items: data.items.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item)
    });
  };

  const addItem = (kind: 'photo' | 'video') => {
    onChange({
      ...data,
      items: [...data.items, {
        id: `media-${Date.now()}-${data.items.length}`,
        kind,
        title: '',
        caption: '',
        src: '',
        altText: ''
      }]
    });
  };

  const moveItem = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= data.items.length) return;
    const items = [...data.items];
    [items[index], items[targetIndex]] = [items[targetIndex], items[index]];
    onChange({ ...data, items });
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block space-y-1 text-[11px] font-semibold text-slate-600">
          <span>Page heading</span>
          <input
            type="text"
            value={data.heading}
            onChange={(event) => onChange({ ...data, heading: event.target.value })}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-red-500"
          />
        </label>
        <label className="block space-y-1 text-[11px] font-semibold text-slate-600">
          <span>Introduction</span>
          <textarea
            rows={2}
            value={data.description}
            onChange={(event) => onChange({ ...data, description: event.target.value })}
            className="w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-red-500"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xs font-bold text-slate-800">Gallery items ({data.items.length})</h3>
          <p className="mt-1 text-[11px] text-slate-500">
            Use public HTTPS URLs (or same-site paths for photos). Videos must use an embed URL or a direct MP4, WebM, or OGG URL.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => addItem('photo')}
            disabled={data.items.length >= 60}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" /> Add Photo
          </button>
          <button
            type="button"
            onClick={() => addItem('video')}
            disabled={data.items.length >= 60}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" /> Add Video
          </button>
        </div>
      </div>

      {data.items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-xs text-slate-500">
          No photos or videos added yet. Add at least one complete item before publishing.
        </p>
      ) : (
        <div className="space-y-3">
          {data.items.map((item, index) => (
            <fieldset key={item.id} className="space-y-3 rounded-xl border border-slate-200 p-4">
              <legend className="px-1 text-[11px] font-bold text-slate-700">
                {item.kind === 'photo' ? 'Photo' : 'Video'} {index + 1}
              </legend>
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => moveItem(index, 'up')}
                  disabled={index === 0}
                  aria-label={`Move item ${index + 1} up`}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(index, 'down')}
                  disabled={index === data.items.length - 1}
                  aria-label={`Move item ${index + 1} down`}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="block space-y-1 text-[11px] font-semibold text-slate-600">
                  <span>Media type</span>
                  <select
                    value={item.kind}
                    onChange={(event) => updateItem(index, { kind: event.target.value as 'photo' | 'video' })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-red-500"
                  >
                    <option value="photo">Photo</option>
                    <option value="video">Video</option>
                  </select>
                </label>
                <label className="block space-y-1 text-[11px] font-semibold text-slate-600">
                  <span>Title</span>
                  <input
                    type="text"
                    value={item.title}
                    onChange={(event) => updateItem(index, { title: event.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-red-500"
                  />
                </label>
              </div>
              <label className="block space-y-1 text-[11px] font-semibold text-slate-600">
                <span>{item.kind === 'photo' ? 'Image URL' : 'Video URL'}</span>
                <input
                  type="text"
                  value={item.src}
                  onChange={(event) => updateItem(index, { src: event.target.value })}
                  placeholder={item.kind === 'photo' ? 'https://example.com/photo.jpg' : 'https://www.youtube.com/embed/video-id'}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-red-500"
                />
              </label>
              {item.kind === 'photo' && (
                <label className="block space-y-1 text-[11px] font-semibold text-slate-600">
                  <span>Alternative text</span>
                  <input
                    type="text"
                    value={item.altText}
                    onChange={(event) => updateItem(index, { altText: event.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-red-500"
                  />
                </label>
              )}
              <label className="block space-y-1 text-[11px] font-semibold text-slate-600">
                <span>Caption (optional)</span>
                <textarea
                  rows={2}
                  value={item.caption}
                  onChange={(event) => updateItem(index, { caption: event.target.value })}
                  className="w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-red-500"
                />
              </label>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onChange({ ...data, items: data.items.filter((_, itemIndex) => itemIndex !== index) })}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove item
                </button>
              </div>
            </fieldset>
          ))}
        </div>
      )}
    </div>
  );
};
