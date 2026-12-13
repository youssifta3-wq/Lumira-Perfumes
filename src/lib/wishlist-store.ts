"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type WishItem = { id: number; slug: string };

type WishState = {
  items: WishItem[];
  toggle: (item: WishItem) => void;
  has: (id: number) => boolean;
};

export const useWishlist = create<WishState>()(
  persist(
    (set, get) => ({
      items: [],
      toggle: (item) =>
        set((s) => ({
          items: s.items.some((i) => i.id === item.id) ? s.items.filter((i) => i.id !== item.id) : [...s.items, item],
        })),
      has: (id) => get().items.some((i) => i.id === id),
    }),
    { name: "lumira-wishlist" },
  ),
);
