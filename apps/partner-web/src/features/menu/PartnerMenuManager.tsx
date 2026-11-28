'use client';

import { useEffect, useState } from 'react';
import { Camera, Check, ImagePlus, Plus, Store, Trash2, X } from 'lucide-react';
import { GlassCard, SpringButton } from '@food-delvry/ui';

export interface PartnerMenuItem {
  id: string;
  name: string;
  description?: string;
  pricePaise: number;
  discountPct?: number;
  isVeg: boolean;
  isAvailable: boolean;
  imageUrl?: string;
}

function compressImageToDataUrl(file: File, maxWidth = 800): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function PartnerMenuManager() {
  const [items, setItems] = useState<PartnerMenuItem[]>([]);
  const [coverImageUrl, setCoverImageUrl] = useState<string>(
    'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200&auto=format&fit=crop&q=80',
  );
  const [name, setName] = useState('');
  const [priceRupees, setPriceRupees] = useState('');
  const [discountPct, setDiscountPct] = useState('0');
  const [newDishImage, setNewDishImage] = useState<string | undefined>(undefined);
  const [isVeg, setIsVeg] = useState(true);
  const [scanning, setScanning] = useState(false);

  const persist = (next: PartnerMenuItem[]) => {
    setItems(next);
    void fetch('/api/menu-items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 'glasshouse-bistro': next }),
    });
  };

  useEffect(() => {
    fetch('/api/menu-items', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d: Record<string, PartnerMenuItem[]>) => {
        if (d['glasshouse-bistro']) setItems(d['glasshouse-bistro']);
      })
      .catch(() => undefined);

    fetch('/api/store-status', { cache: 'no-store' })
      .then((r) => r.json())
      .then(
        (d: Record<string, boolean | { coverImageUrl?: string }>) => {
          const entry = d['glasshouse-bistro'];
          if (entry && typeof entry === 'object' && entry.coverImageUrl) {
            setCoverImageUrl(entry.coverImageUrl);
          }
        },
      )
      .catch(() => undefined);
  }, []);

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file, 1200);
    setCoverImageUrl(dataUrl);
    void fetch('/api/store-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        'glasshouse-bistro': { coverImageUrl: dataUrl },
      }),
    });
  };

  const handleNewDishPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file, 640);
    setNewDishImage(dataUrl);
  };

  const handleUpdateDishPhoto = async (
    itemId: string,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file, 640);
    persist(
      items.map((m) => (m.id === itemId ? { ...m, imageUrl: dataUrl } : m)),
    );
  };

  const handleAddManual = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = Math.round(Number(priceRupees) * 100);
    if (!name.trim() || !Number.isFinite(parsedPrice) || parsedPrice <= 0) return;

    const newItem: PartnerMenuItem = {
      id: `item-${Date.now().toString(36)}`,
      name: name.trim(),
      pricePaise: parsedPrice,
      discountPct: Math.min(90, Math.max(0, Number(discountPct) || 0)),
      isVeg,
      isAvailable: true,
      ...(newDishImage ? { imageUrl: newDishImage } : {}),
    };
    persist([newItem, ...items]);
    setName('');
    setPriceRupees('');
    setDiscountPct('0');
    setNewDishImage(undefined);
  };

  const handleScanUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanning(true);
    try {
      const form = new FormData();
      form.append('image', file);
      const res = await fetch('/api/menu-scan', { method: 'POST', body: form });
      const data = (await res.json()) as {
        items?: { name: string; priceRupees: number; isVeg: boolean }[];
      };
      if (data.items?.length) {
        const scanned: PartnerMenuItem[] = data.items.map((s, idx) => ({
          id: `scan-${Date.now().toString(36)}-${idx}`,
          name: s.name,
          pricePaise: Math.round(s.priceRupees * 100),
          discountPct: 0,
          isVeg: s.isVeg,
          isAvailable: true,
        }));
        persist([...scanned, ...items]);
      }
    } finally {
      setScanning(false);
      e.target.value = '';
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Facebook-Profile-Style Shop Cover Photo */}
      <div className="liquid-glass relative h-40 w-full overflow-hidden rounded-3xl sm:h-52">
        <img
          src={coverImageUrl}
          alt="Glasshouse Bistro cover"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
        <div className="absolute inset-x-4 bottom-3.5 flex flex-wrap items-end justify-between gap-2 sm:inset-x-5 sm:bottom-4">
          <div className="flex items-center gap-2.5 text-white">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent)] shadow-lg">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold sm:text-base">
                Glasshouse Bistro
              </p>
              <p className="text-[11px] text-white/80">
                Shop Cover Photo • Visible to all customers
              </p>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-black/60 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-black/75 active:scale-95">
            <Camera className="h-3.5 w-3.5" />
            <span>Edit Cover Photo</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => void handleCoverUpload(e)}
              className="hidden"
            />
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Menu &amp; Stock Manager</h2>
        <label className="liquid-glass inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold hover:opacity-90">
          <Camera className="h-4 w-4 text-[var(--accent)]" />
          <span>{scanning ? 'Scanning Menu...' : 'Scan Menu Photo'}</span>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => void handleScanUpload(e)}
            className="hidden"
          />
        </label>
      </div>

      <GlassCard>
        <form onSubmit={handleAddManual} className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Dish name (e.g. Paneer Tikka)"
            aria-label="Dish name"
            className="rounded-xl bg-black/5 px-3 py-2 text-sm outline-none sm:col-span-2 dark:bg-white/10"
          />
          <input
            type="number"
            min="1"
            value={priceRupees}
            onChange={(e) => setPriceRupees(e.target.value)}
            placeholder="Price (₹)"
            aria-label="Price in rupees"
            className="rounded-xl bg-black/5 px-3 py-2 text-sm outline-none dark:bg-white/10"
          />
          <input
            type="number"
            min="0"
            max="90"
            value={discountPct}
            onChange={(e) => setDiscountPct(e.target.value)}
            placeholder="Discount %"
            aria-label="Discount percentage"
            className="rounded-xl bg-black/5 px-3 py-2 text-sm outline-none dark:bg-white/10"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsVeg((v) => !v)}
                className="rounded-full bg-black/5 px-3.5 py-1.5 text-xs font-semibold cursor-pointer dark:bg-white/10"
              >
                {isVeg ? 'Veg' : 'Non-Veg'}
              </button>
              <label className="liquid-glass inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold hover:opacity-90">
                <ImagePlus className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>{newDishImage ? 'Photo Ready' : 'Add Dish Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleNewDishPhoto(e)}
                  className="hidden"
                />
              </label>
            </div>
            <SpringButton type="submit">
              <Plus className="h-4 w-4" />
              Add Dish
            </SpringButton>
          </div>
        </form>
      </GlassCard>

      {items.map((item) => (
        <GlassCard key={item.id} className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-black/5 dark:bg-white/10">
              {item.imageUrl ? (
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[var(--text-secondary)]">
                  <ImagePlus className="h-5 w-5" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-sm border-2 ${
                    item.isVeg ? 'border-emerald-500' : 'border-red-500'
                  }`}
                />
                <p className="truncate text-sm font-semibold">{item.name}</p>
              </div>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                ₹{(item.pricePaise / 100).toFixed(0)}
                {item.discountPct ? ` • ${item.discountPct}% OFF` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="liquid-glass inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold hover:opacity-90">
              <Camera className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>{item.imageUrl ? 'Update Photo' : 'Add Photo'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => void handleUpdateDishPhoto(item.id, e)}
                className="hidden"
              />
            </label>

            <SpringButton
              variant={item.isAvailable ? 'glass' : 'primary'}
              onClick={() =>
                persist(
                  items.map((m) =>
                    m.id === item.id ? { ...m, isAvailable: !m.isAvailable } : m,
                  ),
                )
              }
            >
              {item.isAvailable ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  Available
                </>
              ) : (
                <>
                  <X className="h-3.5 w-3.5" />
                  Unavailable
                </>
              )}
            </SpringButton>
            <button
              type="button"
              onClick={() => persist(items.filter((m) => m.id !== item.id))}
              aria-label={`Remove ${item.name}`}
              className="rounded-full p-2 text-[var(--text-secondary)] hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </GlassCard>
      ))}
    </div>
  );
}
