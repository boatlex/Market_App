import { useState, useEffect, useMemo, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Product } from '../types';

const ACTIVITY_STORAGE_KEY = '@didwa_user_activity_v1';

interface ActivityProfile {
  categories: Record<string, number>;
  productTypes: Record<string, number>;
  regions: Record<string, number>;
  recentSearches: string[];
  viewedProductIds: string[];
}

const DEFAULT_PROFILE: ActivityProfile = {
  categories: {},
  productTypes: {},
  regions: {},
  recentSearches: [],
  viewedProductIds: [],
};

export function useRecommendedProducts(
  allProducts: Product[] = [],
  wishList: Product[] = [],
  activeFilters?: { category?: string; region?: string; search?: string }
) {
  const [profile, setProfile] = useState<ActivityProfile>(DEFAULT_PROFILE);

  // Load persisted activity on mount
  useEffect(() => {
    AsyncStorage.getItem(ACTIVITY_STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          setProfile({ ...DEFAULT_PROFILE, ...JSON.parse(raw) });
        }
      })
      .catch(() => {});
  }, []);

  const persistProfile = useCallback((updater: (prev: ActivityProfile) => ActivityProfile) => {
    setProfile((prev) => {
      const next = updater(prev);
      AsyncStorage.setItem(ACTIVITY_STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  // Track active filter & search interactions on the page
  useEffect(() => {
    if (!activeFilters) return;
    const { category, region, search } = activeFilters;
    if (!category && !region && (!search || search.trim().length < 2)) return;

    persistProfile((prev) => {
      const nextCategories = { ...prev.categories };
      const nextRegions = { ...prev.regions };
      let nextSearches = [...prev.recentSearches];

      if (category) {
        nextCategories[category] = (nextCategories[category] || 0) + 2;
      }
      if (region) {
        nextRegions[region] = (nextRegions[region] || 0) + 1;
      }
      if (search && search.trim().length >= 2) {
        const clean = search.trim().toLowerCase();
        nextSearches = [clean, ...nextSearches.filter((s) => s !== clean)].slice(0, 6);
      }

      return {
        ...prev,
        categories: nextCategories,
        regions: nextRegions,
        recentSearches: nextSearches,
      };
    });
  }, [activeFilters?.category, activeFilters?.region, activeFilters?.search, persistProfile]);

  // Call this whenever a user taps a product card on the page
  const trackProductView = useCallback(
    (item: Product) => {
      if (!item?._id) return;
      persistProfile((prev) => {
        const nextCategories = { ...prev.categories };
        const nextTypes = { ...prev.productTypes };
        const nextRegions = { ...prev.regions };

        if (item.category) {
          nextCategories[item.category] = (nextCategories[item.category] || 0) + 3;
        }
        if (item.productType) {
          nextTypes[item.productType] = (nextTypes[item.productType] || 0) + 4;
        }
        if (item.region) {
          nextRegions[item.region] = (nextRegions[item.region] || 0) + 1;
        }

        const nextViewed = [
          String(item._id),
          ...prev.viewedProductIds.filter((id) => id !== String(item._id)),
        ].slice(0, 20);

        return {
          ...prev,
          categories: nextCategories,
          productTypes: nextTypes,
          regions: nextRegions,
          viewedProductIds: nextViewed,
        };
      });
    },
    [persistProfile]
  );

  // Score and rank products based on live page activity + wishlist
  const recommendedProducts = useMemo(() => {
    if (!Array.isArray(allProducts) || allProducts.length === 0) return [];

    // Combine saved wishlist categories with live page activity
    const categoryWeights = { ...profile.categories };
    const typeWeights = { ...profile.productTypes };
    const wishListIds = new Set(wishList.map((w) => String(w._id)));

    wishList.forEach((w) => {
      if (w.category) categoryWeights[w.category] = (categoryWeights[w.category] || 0) + 4;
      if (w.productType) typeWeights[w.productType] = (typeWeights[w.productType] || 0) + 5;
    });

    const hasActivity =
      Object.keys(categoryWeights).length > 0 ||
      Object.keys(typeWeights).length > 0 ||
      profile.recentSearches.length > 0;

    if (!hasActivity) return [];

    const scored = allProducts
      .filter((item) => item?.isAvailable !== false)
      .map((item) => {
        let score = 0;

        if (item.category && categoryWeights[item.category]) {
          score += categoryWeights[item.category] * 2;
        }
        if (item.productType && typeWeights[item.productType]) {
          score += typeWeights[item.productType] * 3;
        }
        if (item.region && profile.regions[item.region]) {
          score += profile.regions[item.region];
        }

        const titleLower = (item.name || '').toLowerCase();
        profile.recentSearches.forEach((term) => {
          if (titleLower.includes(term)) score += 5;
        });

        // Slightly deprioritize items already saved or just viewed so fresh discoveries appear first
        if (wishListIds.has(String(item._id))) score -= 2;
        if (profile.viewedProductIds[0] === String(item._id)) score -= 4;

        return { item, score };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, 12).map((entry) => entry.item);
  }, [allProducts, wishList, profile]);

  return {
    recommendedProducts,
    trackProductView,
  };
}
