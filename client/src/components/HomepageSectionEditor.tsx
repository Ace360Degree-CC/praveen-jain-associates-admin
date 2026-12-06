import React from 'react';
import { Plus, Trash2 } from 'lucide-react';

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
type JsonObject = { [key: string]: JsonValue };

interface HomepageSectionEditorProps {
  data: JsonObject;
  onChange: (data: JsonObject) => void;
}

const itemTemplates: Record<string, JsonValue> = {
  bulletPoints: '',
  assurances: '',
  items: '',
  points: '',
  phrases: '',
  quotes: '',
  benefits: '',
  groups: { id: 'new-group', title: '', description: '', benefit: '', links: [{ label: '', href: '' }], cta: '' },
  links: { label: '', href: '' },
  packages: { name: '', description: '', benefits: [''], ctaText: '', ctaTarget: '#lead' },
  reasons: { title: '', detail: '' },
  tools: { title: '', href: '/' },
  trustMetrics: { value: '', label: '' },
  reviews: { text: '', author: '', badge: '' }
};

const humanize = (value: string) =>
  value.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]/g, ' ').replace(/^./, (letter) => letter.toUpperCase());

const clone = <T extends JsonValue>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const setValueAtPath = (root: JsonValue, path: Array<string | number>, value: JsonValue): JsonValue => {
  if (path.length === 0) return value;
  const [key, ...remaining] = path;
  if (Array.isArray(root) && typeof key === 'number') {
    return root.map((item, index) => index === key ? setValueAtPath(item, remaining, value) : item);
  }
  if (root && typeof root === 'object' && !Array.isArray(root) && typeof key === 'string') {
    return { ...root, [key]: setValueAtPath(root[key], remaining, value) };
  }
  return root;
};

export const HomepageSectionEditor: React.FC<HomepageSectionEditorProps> = ({ data, onChange }) => {
  const updateAt = (path: Array<string | number>, value: JsonValue) => {
    onChange(setValueAtPath(data, path, value) as JsonObject);
  };

  const renderField = (value: JsonValue, path: Array<string | number>, label: string): React.ReactNode => {
    if (Array.isArray(value)) {
      const propertyName = String(path[path.length - 1] ?? '');
      const template = propertyName === 'groups' && path.includes('collection')
        ? { title: '', items: [''] }
        : itemTemplates[propertyName] ?? value[0] ?? '';
      return (
        <fieldset key={path.join('.')} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
          <legend className="px-1 text-[11px] font-bold text-slate-700">{label}</legend>
          {value.map((item, index) => (
            <div key={`${path.join('.')}-${index}`} className="flex items-start gap-2">
              <div className="min-w-0 flex-1">{renderField(item, [...path, index], `${label} ${index + 1}`)}</div>
              <button
                type="button"
                onClick={() => updateAt(path, value.filter((_, itemIndex) => itemIndex !== index))}
                className="mt-1 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
                aria-label={`Remove ${label} ${index + 1}`}
              >
                <Trash2 className="h-4 w-4" />
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              const nextItem = clone(template);
              if (nextItem && typeof nextItem === 'object' && !Array.isArray(nextItem) && 'id' in nextItem) {
                nextItem.id = `local-${Date.now()}`;
              }
              updateAt(path, [...value, nextItem]);
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700"
          >
            <Plus className="h-3.5 w-3.5" /> Add {label.replace(/s$/, '')}
          </button>
        </fieldset>
      );
    }

    if (value && typeof value === 'object') {
      return (
        <fieldset key={path.join('.')} className="space-y-3 rounded-xl border border-slate-200 p-3">
          <legend className="px-1 text-[11px] font-bold text-slate-700">{label}</legend>
          {Object.entries(value).map(([key, child]) => renderField(child, [...path, key], humanize(key)))}
        </fieldset>
      );
    }

    const fieldName = String(path[path.length - 1] ?? '');
    if (typeof value === 'boolean') {
      return (
        <label key={path.join('.')} className="flex items-center gap-2 text-xs font-medium text-slate-700">
          <input type="checkbox" checked={value} onChange={(event) => updateAt(path, event.target.checked)} />
          {label}
        </label>
      );
    }
    if (typeof value === 'number') {
      return (
        <label key={path.join('.')} className="block space-y-1 text-[11px] font-semibold text-slate-600">
          <span>{label}</span>
          <input
            type="number"
            min={fieldName === 'rating' ? 0 : undefined}
            max={fieldName === 'rating' ? 5 : undefined}
            step={fieldName === 'rating' ? 0.1 : 1}
            value={value}
            onChange={(event) => updateAt(path, Number(event.target.value))}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-red-500"
          />
        </label>
      );
    }

    const textValue = typeof value === 'string' ? value : '';
    const multiline = /description|text|detail|statement|badge|heading/i.test(fieldName) && textValue.length > 70;
    return (
      <label key={path.join('.')} className="block space-y-1 text-[11px] font-semibold text-slate-600">
        <span>{label}</span>
        {multiline ? (
          <textarea
            rows={3}
            value={textValue}
            onChange={(event) => updateAt(path, event.target.value)}
            className="w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-red-500"
          />
        ) : (
          <input
            type="text"
            value={textValue}
            onChange={(event) => updateAt(path, event.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-red-500"
          />
        )}
      </label>
    );
  };

  return (
    <div className="grid gap-3 md:grid-cols-2">
      {Object.entries(data).map(([key, value]) => renderField(value, [key], humanize(key)))}
    </div>
  );
};
