import React, { useState, ComponentProps, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, Href } from 'expo-router';
import SafeScreen from '../../components/SafeScreen';
import useProducts, { ProductFilters } from '../../hooks/useProducts';
import { useTrendingProducts } from '../../hooks/useTrendingProducts';
import { FormInput } from '../../components/FormInput';
import { ProductCard } from '../../components/ProductCard';
import { FilterModal } from '../../components/FilterModal';
import { FormDropdown } from '../../components/FormDropdown';
import { SelectionModal } from '../../components/SelectionModal';
import {
  SubCategoryModal,
  SPECIAL_ROUTE_SUBCATEGORIES,
} from '../../components/SubCetegoryModal';
import { ProductSubCategoryModal } from '../../components/ProductSubCategoryModal';
import {
  GHANA_REGIONS,
  GHANA_DISTRICTS_BY_REGION,
  PRODUCT_CATEGORIES,
  PRODUCT_CONDITIONS,
  FOOD_CONDITIONS,
  CATEGORY_CONFIG,
  SUB_CATEGORIES_BY_CATEGORY,
  SUB_SUB_CATEGORIES_BY_SUBCATEGORY,
} from '../../constants/products';

const INITIAL_FILTERS: ProductFilters = {
  limit: 10,
  search: '',
  category: '',
  productType: '',
  subSubCategory: '',
  unitOfMeasurement: '',
  region: '',
  district: '',
  condition: '',
  minPrice: '',
  maxPrice: '',
  isAvailable: 'true',

  // Vehicles
  fuelType: '',
  transmission: '',
  maxMileage: '',
  minYear: '',
  maxYear: '',
  isRegistered: '',
  exchangePossible: '',

  // Property & Real Estate
  listingType: '',
  bedrooms: '',
  furnishingStatus: '',
  landType: '',

  // Electronics, Phones & Tablets
  ram: '',
  storageCapacity: '',
  network: '',

  // Fashion & Apparel
  gender: '',
  size: '',

  // Heavy Equipment
  powerSource: '',
};

const clearCategorySpecFilters = (base: ProductFilters): ProductFilters => ({
  ...base,
  subSubCategory: '',
  unitOfMeasurement: '',
  fuelType: '',
  transmission: '',
  maxMileage: '',
  minYear: '',
  maxYear: '',
  isRegistered: '',
  exchangePossible: '',
  listingType: '',
  bedrooms: '',
  furnishingStatus: '',
  landType: '',
  ram: '',
  storageCapacity: '',
  network: '',
  gender: '',
  size: '',
  powerSource: '',
});

const HomeScreen = () => {
  const router = useRouter();

  // Modal visibility & selection states
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const [showRegionModal, setShowRegionModal] = useState(false);
  const [showDistrictModal, setShowDistrictModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showConditionModal, setShowConditionModal] = useState(false);
  const [showSpecialSubModal, setShowSpecialSubModal] = useState(false);
  const [showProductSubModal, setShowProductSubModal] = useState(false);
  const [selectedMainCategory, setSelectedMainCategory] = useState<string>('');
  const [showFilterSubCategoryModal, setShowFilterSubCategoryModal] = useState(false);

  // Query filter states
  const [activeFilters, setActiveFilters] = useState<ProductFilters>(INITIAL_FILTERS);
  const [tempFilters, setTempFilters] = useState<ProductFilters>(INITIAL_FILTERS);

  const { results, isLoading, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useProducts(activeFilters);
  const { data: trendingProducts = [] } = useTrendingProducts(activeFilters.region, 10);

  const { width: screenWidth } = useWindowDimensions();
  const numColumns =
    screenWidth >= 1280 ? 5 : screenWidth >= 1024 ? 4 : screenWidth >= 768 ? 3 : 2;

  const activeSpecFilterCount = useMemo(() => {
    const specKeys: (keyof ProductFilters)[] = [
      'unitOfMeasurement',
      'fuelType',
      'transmission',
      'maxMileage',
      'minYear',
      'maxYear',
      'isRegistered',
      'exchangePossible',
      'listingType',
      'bedrooms',
      'furnishingStatus',
      'landType',
      'ram',
      'storageCapacity',
      'network',
      'gender',
      'size',
      'powerSource',
      'isOem',
    ];
    return specKeys.reduce((count, key) => (activeFilters[key] ? count + 1 : count), 0);
  }, [activeFilters]);



  const handleInputChange = (field: keyof ProductFilters, value: string) => {
    setTempFilters((prev) => {
      let updated = { ...prev, [field]: value };
      if (field === 'region') updated.district = '';
      if (field === 'category' && prev.category !== value) {
        updated.productType = '';
        updated.subSubCategory = '';
        updated.condition = ''; // Reset condition when switching between Foods & other categories
        updated = clearCategorySpecFilters(updated);
      }
      if (field === 'productType' && prev.productType !== value) {
        updated.subSubCategory = '';
      }
      return updated;
    });
  };


  const handleApplyFilters = () => {
    const cleaned = tempFilters.category
      ? { ...tempFilters }
      : clearCategorySpecFilters(tempFilters);
    setActiveFilters(cleaned);
    setShowFilterSheet(false);
  };

  const handleResetFilters = () => {
    setTempFilters(INITIAL_FILTERS);
    setActiveFilters(INITIAL_FILTERS);
    setShowFilterSheet(false);
  };

  const activeDistricts = tempFilters.region
    ? GHANA_DISTRICTS_BY_REGION[
    tempFilters.region as keyof typeof GHANA_DISTRICTS_BY_REGION
    ] || []
    : [];

  const formattedLocationLabel = useMemo(() => {
    if (!activeFilters.region) return 'Ghana';
    const shortDistrict = activeFilters.district
      ? ` - ${activeFilters.district.split(' ')[0]}`
      : '';
    return `${activeFilters.region}${shortDistrict}`;
  }, [activeFilters.region, activeFilters.district]);

  const handleCategoryPress = (category: string) => {
    // 1. Special categories -> open standalone Special SubCategoryModal
    if (SPECIAL_ROUTE_SUBCATEGORIES[category]) {
      setSelectedMainCategory(category);
      setShowSpecialSubModal(true);
      return;
    }

    // 2. Regular product categories -> open ProductSubCategoryModal
    const subs =
      SUB_CATEGORIES_BY_CATEGORY[
      category as keyof typeof SUB_CATEGORIES_BY_CATEGORY
      ] || [];
    if (subs.length > 0) {
      setSelectedMainCategory(category);
      setShowProductSubModal(true);
      return;
    }

    // 3. Fallback direct toggle if no subcategories exist
    const nextCategory = activeFilters.category === category ? '' : category;
    const applyNext = (prev: ProductFilters) => {
      const base = { ...prev, category: nextCategory, productType: '' };
      return clearCategorySpecFilters(base);
    };
    setActiveFilters(applyNext);
    setTempFilters(applyNext);
  };

  const renderHeader = () => (
    <View className="mb-3">
      {/* HORIZONTAL CATEGORY SELECTOR */}
      <View className="bg-white py-3 border-b border-gray-100">
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={PRODUCT_CATEGORIES}
          keyExtractor={(item) => item}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 14 }}

          renderItem={({ item: category }) => {
            const config = CATEGORY_CONFIG[category] || {
              icon: 'grid-outline',
              color: '#16A34A',
              bgColor: 'bg-green-50',
            };
            const isSelected = activeFilters.category === category;

            return (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => handleCategoryPress(category)}
                className="items-center w-16"
              >
                <View
                  className={`w-12 h-12 rounded-2xl items-center justify-center mb-1.5 border ${isSelected
                    ? 'bg-green-600 border-green-600'
                    : `${config.bgColor} border-gray-100`
                    }`}
                >

                  <Ionicons
                    name={config.icon as ComponentProps<typeof Ionicons>['name']}
                    size={22}
                    color={isSelected ? '#FFFFFF' : config.color}
                  />
                </View>
                <Text
                  numberOfLines={2}
                  className={`text-[10px] text-center leading-3 ${isSelected ? 'font-bold text-green-700' : 'font-medium text-gray-700'
                    }`}
                >
                  {category}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* ACTIVE CATEGORY, SUBCATEGORY & SUB-SUBCATEGORY PILL */}
      {Boolean(activeFilters.category) && (
        <View className="bg-white border-b border-gray-100 px-4 py-2.5">
          {/* Top Row: Breadcrumb & Clear Button */}
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center flex-1 mr-2">
              <Text className="text-xs font-bold text-gray-900" numberOfLines={1}>
                {[
                  activeFilters.category,
                  activeFilters.productType,
                  activeFilters.subSubCategory,
                ]
                  .filter(Boolean)
                  .join(' • ')}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                const cleared = clearCategorySpecFilters({
                  ...activeFilters,
                  category: '',
                  productType: '',
                  subSubCategory: '',
                });
                setActiveFilters(cleared);
                setTempFilters(cleared);
              }}
              className="bg-gray-100 px-2.5 py-1 rounded-full"
            >
              <Text className="text-[11px] font-semibold text-gray-600">
                All Categories ✕
              </Text>
            </TouchableOpacity>
          </View>

          {/* Second Row: Horizontal Sub-Subcategory Quick Filter Chips */}
          {activeFilters.productType &&
            (SUB_SUB_CATEGORIES_BY_SUBCATEGORY[activeFilters.productType]?.length ?? 0) > 0 && (
              <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                data={SUB_SUB_CATEGORIES_BY_SUBCATEGORY[activeFilters.productType]}
                keyExtractor={(item) => item}
                contentContainerStyle={{ gap: 8, paddingTop: 10 }}
                renderItem={({ item: subSub }) => {
                  const isSubSubSelected = activeFilters.subSubCategory === subSub;
                  return (
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() => {
                        const nextVal = isSubSubSelected ? '' : subSub;
                        setActiveFilters((prev) => ({
                          ...prev,
                          subSubCategory: nextVal,
                        }));
                        setTempFilters((prev) => ({
                          ...prev,
                          subSubCategory: nextVal,
                        }));
                      }}
                      className={`px-3 py-1.5 rounded-full border ${isSubSubSelected
                        ? 'bg-green-600 border-green-600'
                        : 'bg-gray-50 border-gray-200'
                        }`}
                    >
                      <Text
                        className={`text-xs font-semibold ${isSubSubSelected ? 'text-white' : 'text-gray-700'
                          }`}
                      >
                        {subSub}
                      </Text>
                    </TouchableOpacity>
                  );
                }}
              />
            )}
        </View>
      )}


      {/* TRENDING CAROUSEL */}
      {!activeFilters.category &&
        !activeFilters.search &&
        Array.isArray(trendingProducts) &&
        trendingProducts.length > 0 && (
          <View className="mt-3">
            <View className="flex-row items-center justify-between px-4 mb-2">
              <View className="flex-row items-center">
                <Ionicons name="flame" size={18} color="#EF4444" />
                <Text className="text-base font-extrabold text-gray-900 ml-1">
                  Trending Ads
                </Text>
              </View>
              <Text className="text-xs text-gray-400 font-medium">
                {activeFilters.region || 'Across Ghana'}
              </Text>
            </View>

            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={trendingProducts}
              keyExtractor={(item) => `trending-${item._id}`}
              contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
              renderItem={({ item }) => (
                <ProductCard
                  item={item}
                  cardWidth={Platform.OS === 'web' && screenWidth >= 768 ? 220 : 170}
                  onPress={() =>
                    router.push({
                      pathname: '/product/[id]',
                      params: {
                        id: item._id,
                        sellerID:
                          typeof item.seller === 'object' ? item.seller?._id : item.seller,
                      },
                    } as Href)
                  }
                />
              )}
            />
          </View>
        )}

      {/* LATEST ADS SECTION HEADER */}
      <View className="flex-row items-center justify-between px-4 mt-4 mb-1">
        <Text className="text-base font-extrabold text-gray-900">
          {activeFilters.category || activeFilters.search
            ? 'Filtered Listings'
            : 'Latest Ads'}
        </Text>
        <Text className="text-xs text-gray-500 font-medium">
          {results.length} {results.length === 1 ? 'item' : 'items'}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeScreen>
      <View className="flex-1 bg-gray-50">
        {/* STICKY TOP SEARCH HEADER */}
        <View className="px-4 py-2 flex-row items-center space-x-2 gap-2 border-b border-gray-100 bg-white">
          <View>
            <View className="flex-1 justify-center items-center mb-2">
              <FormDropdown
                label=""
                placeholder="Ghana"
                value={formattedLocationLabel}
                onPress={() => {
                  setTempFilters({ ...activeFilters });
                  setShowRegionModal(true);
                }}
              />
            </View>

            {Boolean(activeFilters.region) && (
              <TouchableOpacity
                onPress={() => {
                  const cleared = { ...activeFilters, region: '', district: '' };
                  setActiveFilters(cleared);
                  setTempFilters(cleared);
                }}
                className="bg-red-50 border border-red-100 rounded-xl h-11 px-3 items-center justify-center"
              >
                <Text className="text-red-500 text-xs font-bold">All Ghana</Text>
              </TouchableOpacity>
            )}
          </View>

          <View className="flex-1 justify-center mb-2">
            <FormInput
              label=""
              placeholder="What are you looking for?..."
              value={activeFilters.search}
              onChangeText={(text) =>
                setActiveFilters((prev) => ({ ...prev, search: text }))
              }
            />
          </View>

          <TouchableOpacity
            onPress={() => {
              setTempFilters({ ...activeFilters });
              setShowFilterSheet(true);
            }}
            className="bg-gray-100 border border-gray-200 rounded-xl items-center justify-center h-12 w-12 relative"
          >
            <Ionicons name="options-outline" size={22} color="#000" />
            {activeSpecFilterCount > 0 && (
              <View className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-green-600 items-center justify-center">
                <Text className="text-[10px] font-bold text-white">
                  {activeSpecFilterCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* MAIN PRODUCT FEED */}
        {isLoading && results.length === 0 ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#16A34A" />
          </View>
        ) : (
          <FlatList
            key={`feed-cols-${numColumns}`}
            data={results}
            numColumns={numColumns}
            keyExtractor={(item) => item._id}
            ListHeaderComponent={renderHeader}
            contentContainerStyle={{ paddingBottom: 100 }}
            columnWrapperStyle={{ justifyContent: 'flex-start', gap: 12 }}
            renderItem={({ item }) => (
              <ProductCard
                item={item}
                onPress={() =>
                  router.push({
                    pathname: '/product/[id]',
                    params: {
                      id: item._id,
                      sellerID:
                        typeof item.seller === 'object' ? item.seller?._id : item.seller,
                    },
                  } as Href)
                }
              />
            )}
            onEndReached={() => {
              if (hasNextPage && !isFetchingNextPage) {
                fetchNextPage();
              }
            }}
            onEndReachedThreshold={0.4}
            ListFooterComponent={
              isFetchingNextPage ? (
                <View className="py-4 items-center">
                  <ActivityIndicator size="small" color="#16A34A" />
                </View>
              ) : undefined
            }
            ListEmptyComponent={
              <View className="items-center justify-center py-16 px-6">
                <Ionicons name="search-outline" size={44} color="#9CA3AF" />
                <Text className="text-base font-bold text-gray-800 mt-3">
                  No listings found
                </Text>
                <Text className="text-xs text-gray-500 text-center mt-1">
                  Try clearing some filters or searching in another region.
                </Text>
                <TouchableOpacity
                  onPress={handleResetFilters}
                  className="mt-4 bg-green-600 px-5 py-2.5 rounded-xl"
                >
                  <Text className="text-white text-xs font-bold">Reset All Filters</Text>
                </TouchableOpacity>
              </View>
            }
          />
        )}

        {/* FILTER MODAL */}
        <FilterModal
          visible={showFilterSheet}
          onClose={() => setShowFilterSheet(false)}
          tempFilters={tempFilters}
          setTempFilters={setTempFilters}
          onApplyFilters={handleApplyFilters}
          onResetFilters={handleResetFilters}
          setShowRegionModal={setShowRegionModal}
          setShowDistrictModal={setShowDistrictModal}
          setShowCategoryModal={setShowCategoryModal}
          setShowSubCategoryModal={setShowFilterSubCategoryModal}
          setShowConditionModal={setShowConditionModal}
        />

        {/* REGION PICKER MODAL */}
        <SelectionModal
          visible={showRegionModal}
          title="Select Region"
          items={GHANA_REGIONS}
          selectedValue={tempFilters.region}
          onSelect={(val) => {
            if (showFilterSheet) {
              handleInputChange('region', val);
            } else {
              const updated = { ...activeFilters, region: val, district: '' };
              setActiveFilters(updated);
              setTempFilters(updated);
            }
            setShowRegionModal(false);
          }}
          onClose={() => setShowRegionModal(false)}
        />

        {/* DISTRICT PICKER MODAL */}
        <SelectionModal
          visible={showDistrictModal}
          title="Select District"
          items={activeDistricts}
          selectedValue={tempFilters.district}
          onSelect={(val) => {
            handleInputChange('district', val);
            setShowDistrictModal(false);
          }}
          onClose={() => setShowDistrictModal(false)}
        />

        {/* CATEGORY PICKER MODAL */}
        <SelectionModal
          visible={showCategoryModal}
          title="Select Category"
          items={PRODUCT_CATEGORIES}
          selectedValue={tempFilters.category}
          onSelect={(val) => {
            handleInputChange('category', val);
            setShowCategoryModal(false);
          }}
          onClose={() => setShowCategoryModal(false)}
        />

        {/* CONDITION PICKER MODAL */}
        <SelectionModal
          visible={showConditionModal}
          title="Select Condition"
          items={PRODUCT_CONDITIONS}
          selectedValue={tempFilters.condition}
          onSelect={(val) => {
            handleInputChange('condition', val);
            setShowConditionModal(false);
          }}
          onClose={() => setShowConditionModal(false)}
        />

        {/* SPECIAL ROUTES SUBCATEGORY MODAL */}
        <SubCategoryModal
          visible={showSpecialSubModal}
          mainCategory={selectedMainCategory}
          onClose={() => setShowSpecialSubModal(false)}
        />

        <SelectionModal
          visible={showFilterSubCategoryModal}
          title={`Select ${tempFilters.category || 'Sub-Category'}`}
          items={
            tempFilters.category
              ? SUB_CATEGORIES_BY_CATEGORY[
              tempFilters.category as keyof typeof SUB_CATEGORIES_BY_CATEGORY
              ] || []
              : []
          }
          selectedValue={tempFilters.productType || ''}
          onSelect={(val) => {
            handleInputChange('productType', val);
            setShowFilterSubCategoryModal(false);
          }}
          onClose={() => setShowFilterSubCategoryModal(false)}
        />

        {/* REGULAR PRODUCT SUBCATEGORY MODAL */}
        <ProductSubCategoryModal
          visible={showProductSubModal}
          mainCategory={selectedMainCategory}
          selectedCategory={activeFilters.category || ''}
          selectedProductType={activeFilters.productType || ''}
          onSelect={(cat, subCat) => {
            const applyNext = (prev: ProductFilters) => {
              const cleaned =
                prev.category === cat ? prev : clearCategorySpecFilters(prev);
              return {
                ...cleaned,
                category: cat,
                productType: subCat,
              };
            };
            setActiveFilters(applyNext);
            setTempFilters(applyNext);
            setShowProductSubModal(false);
          }}
          onClose={() => setShowProductSubModal(false)}
        />

      </View>
    </SafeScreen>
  );
};

export default HomeScreen;




// import React, { useState, ComponentProps, useMemo } from 'react';
// import {
//   View,
//   Text,
//   FlatList,
//   TouchableOpacity,
//   ActivityIndicator,
//   useWindowDimensions,
//   Platform,
// } from 'react-native';
// import { Ionicons } from '@expo/vector-icons';
// import { useRouter, Href } from 'expo-router';
// import SafeScreen from '../../components/SafeScreen';
// import useProducts, { ProductFilters } from '../../hooks/useProducts';
// import { useTrendingProducts } from '../../hooks/useTrendingProducts';
// import { FormInput } from '../../components/FormInput';
// import { ProductCard } from '../../components/ProductCard';
// import { FilterModal } from '../../components/FilterModal';
// import { FormDropdown } from '../../components/FormDropdown';
// import { SelectionModal } from '../../components/SelectionModal';
// import {
//   SubCategoryModal,
//   SPECIAL_ROUTE_SUBCATEGORIES,
// } from '../../components/SubCetegoryModal';
// import { ProductSubCategoryModal } from '../../components/ProductSubCategoryModal';
// import {
//   GHANA_REGIONS,
//   GHANA_DISTRICTS_BY_REGION,
//   PRODUCT_CATEGORIES,
//   PRODUCT_CONDITIONS,
//   CATEGORY_CONFIG,
//   SUB_CATEGORIES_BY_CATEGORY,
// } from '../../constants/products';

// const INITIAL_FILTERS: ProductFilters = {
//   limit: 10,
//   search: '',
//   category: '',
//   productType: '',
//   region: '',
//   district: '',
//   condition: '',
//   minPrice: '',
//   maxPrice: '',
//   isAvailable: 'true',
//   fuelType: '',
//   transmission: '',
//   maxMileage: '',
//   minYear: '',
//   maxYear: '',
//   isRegistered: '',
//   exchangePossible: '',
// };

// const isVehicleCategory = (category?: string, productType?: string) => {
//   const combined = `${category || ''} ${productType || ''}`.toLowerCase();
//   return (
//     combined.includes('vehicle') ||
//     combined.includes('car') ||
//     combined.includes('auto') ||
//     combined.includes('motor')
//   );
// };

// const HomeScreen = () => {
//   const router = useRouter();

//   // Modal visibility & selection states
//   const [showFilterSheet, setShowFilterSheet] = useState(false);
//   const [showRegionModal, setShowRegionModal] = useState(false);
//   const [showDistrictModal, setShowDistrictModal] = useState(false);
//   const [showCategoryModal, setShowCategoryModal] = useState(false);
//   const [showConditionModal, setShowConditionModal] = useState(false);
//   const [showSpecialSubModal, setShowSpecialSubModal] = useState(false);
//   const [showProductSubModal, setShowProductSubModal] = useState(false);
//   const [selectedMainCategory, setSelectedMainCategory] = useState<string>('');

//   // Query filter states
//   const [activeFilters, setActiveFilters] = useState<ProductFilters>(INITIAL_FILTERS);
//   const [tempFilters, setTempFilters] = useState<ProductFilters>(INITIAL_FILTERS);

//   const { results, isLoading, hasNextPage, isFetchingNextPage, fetchNextPage } =
//     useProducts(activeFilters);
//   const { data: trendingProducts = [] } = useTrendingProducts(activeFilters.region, 10);

//   const { width: screenWidth } = useWindowDimensions();
//   const numColumns =
//     screenWidth >= 1280 ? 5 : screenWidth >= 1024 ? 4 : screenWidth >= 768 ? 3 : 2;

//   const activeCarFilterCount = useMemo(() => {
//     let count = 0;
//     if (activeFilters.fuelType) count++;
//     if (activeFilters.transmission) count++;
//     if (activeFilters.maxMileage) count++;
//     if (activeFilters.minYear) count++;
//     if (activeFilters.maxYear) count++;
//     if (activeFilters.isRegistered) count++;
//     if (activeFilters.exchangePossible) count++;
//     return count;
//   }, [activeFilters]);

//   const clearCarFilters = (base: ProductFilters): ProductFilters => ({
//     ...base,
//     fuelType: '',
//     transmission: '',
//     maxMileage: '',
//     minYear: '',
//     maxYear: '',
//     isRegistered: '',
//     exchangePossible: '',
//   });

//   const handleInputChange = (field: keyof ProductFilters, value: string) => {
//     setTempFilters((prev) => {
//       let updated = { ...prev, [field]: value };
//       if (field === 'region') updated.district = '';
//       if (field === 'category') {
//         updated.productType = '';
//         if (!isVehicleCategory(value, '')) {
//           updated = clearCarFilters(updated);
//         }
//       }
//       return updated;
//     });
//   };

//   const handleApplyFilters = () => {
//     const cleaned = isVehicleCategory(tempFilters.category, tempFilters.productType)
//       ? { ...tempFilters }
//       : clearCarFilters(tempFilters);
//     setActiveFilters(cleaned);
//     setShowFilterSheet(false);
//   };

//   const handleResetFilters = () => {
//     setTempFilters(INITIAL_FILTERS);
//     setActiveFilters(INITIAL_FILTERS);
//     setShowFilterSheet(false);
//   };

//   const activeDistricts = tempFilters.region
//     ? GHANA_DISTRICTS_BY_REGION[
//         tempFilters.region as keyof typeof GHANA_DISTRICTS_BY_REGION
//       ] || []
//     : [];

//   const formattedLocationLabel = useMemo(() => {
//     if (!activeFilters.region) return 'Ghana';
//     const shortDistrict = activeFilters.district
//       ? ` - ${activeFilters.district.split(' ')[0]}`
//       : '';
//     return `${activeFilters.region}${shortDistrict}`;
//   }, [activeFilters.region, activeFilters.district]);

//   const handleCategoryPress = (category: string) => {
//     // 1. Special categories -> open standalone Special SubCategoryModal
//     if (SPECIAL_ROUTE_SUBCATEGORIES[category]) {
//       setSelectedMainCategory(category);
//       setShowSpecialSubModal(true);
//       return;
//     }

//     // 2. Regular product categories -> open ProductSubCategoryModal
//     const subs =
//       SUB_CATEGORIES_BY_CATEGORY[
//         category as keyof typeof SUB_CATEGORIES_BY_CATEGORY
//       ] || [];
//     if (subs.length > 0) {
//       setSelectedMainCategory(category);
//       setShowProductSubModal(true);
//       return;
//     }

//     // 3. Fallback direct toggle if no subcategories exist
//     const nextCategory = activeFilters.category === category ? '' : category;
//     const applyNext = (prev: ProductFilters) => {
//       const base = { ...prev, category: nextCategory, productType: '' };
//       return isVehicleCategory(nextCategory, '') ? base : clearCarFilters(base);
//     };
//     setActiveFilters(applyNext);
//     setTempFilters(applyNext);
//   };

//   return (
//     <SafeScreen>
//       <View className="flex-1 bg-gray-50">
//         {/* STICKY TOP SEARCH HEADER */}
//         <View className="px-4 py-2 flex-row items-center space-x-2 gap-2 border-b border-gray-100 bg-white">
//           <View>
//             <View className="flex-1 justify-center items-center mb-2">
//               <FormDropdown
//                 label=""
//                 placeholder="Ghana"
//                 value={formattedLocationLabel}
//                 onPress={() => {
//                   setTempFilters({ ...activeFilters });
//                   setShowRegionModal(true);
//                 }}
//               />
//             </View>

//             {Boolean(activeFilters.region) && (
//               <TouchableOpacity
//                 onPress={() => {
//                   const cleared = { ...activeFilters, region: '', district: '' };
//                   setActiveFilters(cleared);
//                   setTempFilters(cleared);
//                 }}
//                 className="bg-red-50 border border-red-100 rounded-xl h-11 px-3 items-center justify-center"
//               >
//                 <Text className="text-red-500 text-xs font-bold">All Ghana</Text>
//               </TouchableOpacity>
//             )}
//           </View>

//           <View className="flex-1 justify-center mb-2">
//             <FormInput
//               label=""
//               placeholder="What are you looking for?..."
//               value={activeFilters.search}
//               onChangeText={(text) =>
//                 setActiveFilters((prev) => ({ ...prev, search: text }))
//               }
//             />
//           </View>

//           <TouchableOpacity
//             onPress={() => {
//               setTempFilters({ ...activeFilters });
//               setShowFilterSheet(true);
//             }}
//             className="bg-gray-100 border border-gray-200 rounded-xl items-center justify-center h-12 w-12 relative"
//           >
//             <Ionicons name="options-outline" size={22} color="#000" />
//             {activeCarFilterCount > 0 && (
//               <View className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-green-600 items-center justify-center">
//                 <Text className="text-[10px] font-bold text-white">
//                   {activeCarFilterCount}
//                 </Text>
//               </View>
//             )}
//           </TouchableOpacity>
//         </View>

//         {/* PRODUCT FEED */}
//         {isLoading ? (
//           <View className="flex-1 items-center justify-center">
//             <ActivityIndicator color="#16a34a" size="large" />
//           </View>
//         ) : (
//           <FlatList
//             data={results}
//             key={`product-grid-${numColumns}`}
//             keyExtractor={(item: any, index) =>
//               item._id || `product-grid-key-${index}`
//             }
//             contentContainerStyle={{
//               paddingHorizontal: 16,
//               paddingTop: 16,
//               paddingBottom: 40,
//             }}
//             showsVerticalScrollIndicator={Platform.OS === 'web'}
//             numColumns={numColumns}
//             columnWrapperStyle={{ justifyContent: 'flex-start', gap: 12 }}
//             ListHeaderComponent={() => (
//               <>
//                 <View className="bg-white rounded-2xl p-3 mb-4 shadow-sm border border-gray-100">
//                   <View className="flex-row justify-between items-center mb-4 px-1">
//                     <Text className="text-sm font-bold text-gray-800">
//                       {activeFilters.productType
//                         ? `${activeFilters.category} • ${activeFilters.productType}`
//                         : activeFilters.category || 'Browse Categories'}
//                     </Text>
//                     {Boolean(
//                       activeFilters.category ||
//                       activeFilters.productType ||
//                       activeCarFilterCount > 0
//                     ) && (
//                                            <TouchableOpacity
//                         onPress={() => {
//                           const cleared = clearCarFilters({
//                             ...activeFilters,
//                             category: '',
//                             productType: '',
//                           });
//                           setActiveFilters(cleared);
//                           setTempFilters(cleared);
//                         }}
//                       >
//                         <Text className="text-xs text-red-500 font-semibold">
//                           Clear Filter
//                         </Text>
//                       </TouchableOpacity>
//                     )}
//                   </View>

//                   <View className="flex-row flex-wrap justify-start">
//                     {PRODUCT_CATEGORIES.map((category) => {
//                       const config = CATEGORY_CONFIG[category] || {
//                         icon: 'grid-outline',
//                         color: '#4b5563',
//                         bgColor: 'bg-gray-50',
//                       };
//                       const isSelected = activeFilters.category === category;

//                       return (
//                         <TouchableOpacity
//                           key={category}
//                           activeOpacity={0.7}
//                           className="w-[25%] items-center justify-start px-0.5 mb-4"
//                           onPress={() => handleCategoryPress(category)}
//                         >
//                           <View
//                             className={`w-12 h-12 rounded-2xl items-center justify-center mb-1.5 border ${
//                               isSelected
//                                 ? 'border-green-600 bg-green-50'
//                                 : `border-transparent ${config.bgColor}`
//                             }`}
//                           >
//                             <Ionicons
//                               name={
//                                 config.icon as ComponentProps<typeof Ionicons>['name']
//                               }
//                               size={22}
//                               color={isSelected ? '#16a34a' : config.color}
//                             />
//                           </View>
//                           <Text
//                             numberOfLines={2}
//                             className={`text-[11px] text-center leading-tight ${
//                               isSelected
//                                 ? 'font-bold text-green-700'
//                                 : 'font-medium text-gray-700'
//                             }`}
//                           >
//                             {category}
//                           </Text>
//                         </TouchableOpacity>
//                       );
//                     })}
//                   </View>

//                   {/* Active Car Filter Summary Pill */}
//                   {activeCarFilterCount > 0 && (
//                     <View className="flex-row items-center justify-between bg-green-50 border border-green-100 rounded-xl px-3 py-2 mt-1">
//                       <View className="flex-row items-center flex-1 pr-2">
//                         <Ionicons name="car-sport-outline" size={16} color="#16a34a" />
//                         <Text
//                           className="text-xs font-semibold text-green-800 ml-1.5"
//                           numberOfLines={1}
//                         >
//                           {[
//                             activeFilters.fuelType,
//                             activeFilters.minYear && `From ${activeFilters.minYear}`,
//                             activeFilters.maxYear && `To ${activeFilters.maxYear}`,
//                             activeFilters.isRegistered === 'true' && 'Registered',
//                             activeFilters.isRegistered === 'false' && 'Unregistered',
//                             activeFilters.exchangePossible === 'true' &&
//                               'Exchange Possible',
//                             activeFilters.transmission,
//                             activeFilters.maxMileage &&
//                               `≤ ${Number(activeFilters.maxMileage).toLocaleString()} km`,
//                           ]
//                             .filter(Boolean)
//                             .join(' • ')}
//                         </Text>
//                       </View>
//                       <TouchableOpacity
//                         onPress={() => {
//                           setActiveFilters((prev) => clearCarFilters(prev));
//                           setTempFilters((prev) => clearCarFilters(prev));
//                         }}
//                       >
//                         <Text className="text-xs font-bold text-green-700">Clear</Text>
//                       </TouchableOpacity>
//                     </View>
//                   )}
//                 </View>

//                 {/* TRENDING NOW HORIZONTAL CAROUSEL */}
//                 {!activeFilters.search &&
//                   !activeFilters.category &&
//                   trendingProducts.length > 0 && (
//                     <View className="mb-4">
//                       <View className="flex-row items-center justify-between px-1 mb-2.5">
//                         <View className="flex-row items-center gap-1.5">
//                           <Ionicons name="flame" size={18} color="#EA580C" />
//                           <Text className="text-base font-extrabold text-gray-900">
//                             Trending Now
//                           </Text>
//                         </View>
//                         <Text className="text-xs font-semibold text-gray-400">
//                           {activeFilters.region ? `In ${activeFilters.region}` : 'Across Ghana'}
//                         </Text>
//                       </View>

//                       <FlatList
//                         horizontal
//                         data={trendingProducts}
//                         keyExtractor={(item) => `trending-${item._id}`}
//                         showsHorizontalScrollIndicator={Platform.OS === 'web'}
//                         contentContainerStyle={{ gap: 12, paddingRight: 8 }}
//                         renderItem={({ item }) => (
//                           <ProductCard
//                             item={item}
//                             cardWidth={175}
//                             onPress={() =>
//                               router.push({
//                                 pathname: '/product/[id]',
//                                 params: {
//                                   id: item._id,
//                                   sellerID:
//                                     typeof item.seller === 'object'
//                                       ? item.seller?._id
//                                       : item.seller,
//                                 },
//                               })
//                             }
//                           />
//                         )}
//                       />
//                     </View>
//                   )}
//               </>
//             )}
//             renderItem={({ item }) => (
//               <ProductCard
//                 item={item}
//                 onPress={() =>
//                   router.push({
//                     pathname: '/product/[id]',
//                     params: {
//                       id: item._id,
//                       sellerID:
//                         typeof item.seller === 'object'
//                           ? item.seller?._id
//                           : item.seller,
//                     },
//                   })
//                 }
//               />
//             )}
//             onEndReached={() => {
//               if (hasNextPage && !isFetchingNextPage) {
//                 fetchNextPage();
//               }
//             }}
//             onEndReachedThreshold={0.4}
//             ListFooterComponent={() =>
//               isFetchingNextPage ? (
//                 <View className="py-4 items-center">
//                   <ActivityIndicator size="small" color="#16a34a" />
//                 </View>
//               ) : null
//             }
//             ListEmptyComponent={() => (
//               <View className="py-16 items-center justify-center px-6">
//                 <Ionicons name="search-outline" size={44} color="#9CA3AF" />
//                 <Text className="text-gray-800 font-bold text-base mt-3 text-center">
//                   No products found
//                 </Text>
//                 <Text className="text-gray-400 text-xs text-center mt-1">
//                   Try adjusting your search or clearing your active filters.
//                 </Text>
//               </View>
//             )}
//           />
//         )}

//         {/* MODALS */}
//         <FilterModal
//           visible={showFilterSheet}
//           onClose={() => setShowFilterSheet(false)}
//           tempFilters={tempFilters}
//           setTempFilters={setTempFilters}
//           onApplyFilters={handleApplyFilters}
//           onResetFilters={handleResetFilters}
//           setShowRegionModal={setShowRegionModal}
//           setShowDistrictModal={setShowDistrictModal}
//           setShowCategoryModal={setShowCategoryModal}
//           setShowConditionModal={setShowConditionModal}
//         />

//         <SelectionModal
//           visible={showRegionModal}
//           title="Select Region"
//           items={GHANA_REGIONS}
//           selectedValue={tempFilters.region || ''}
//           onSelect={(val) => {
//             handleInputChange('region', val);
//             if (!showFilterSheet) {
//               setActiveFilters((prev) => ({
//                 ...prev,
//                 region: val,
//                 district: '',
//               }));
//             }
//             setShowRegionModal(false);
//           }}
//           onClose={() => setShowRegionModal(false)}
//         />

//                <SelectionModal
//           visible={showDistrictModal}
//           title="Select District"
//           items={activeDistricts}
//           selectedValue={tempFilters.district || ''}
//           onSelect={(val) => {
//             handleInputChange('district', val);
//             if (!showFilterSheet) {
//               setActiveFilters((prev) => ({ ...prev, district: val }));
//             }
//             setShowDistrictModal(false);
//           }}
//           onClose={() => setShowDistrictModal(false)}
//         />

//         <SelectionModal
//           visible={showCategoryModal}
//           title="Select Category"
//           items={PRODUCT_CATEGORIES}
//           selectedValue={tempFilters.category || ''}
//           onSelect={(val) => {
//             handleInputChange('category', val);
//             setShowCategoryModal(false);
//           }}
//           onClose={() => setShowCategoryModal(false)}
//         />

//         <SelectionModal
//           visible={showConditionModal}
//           title="Select Condition"
//           items={PRODUCT_CONDITIONS}
//           selectedValue={tempFilters.condition || ''}
//           onSelect={(val) => {
//             handleInputChange('condition', val);
//             setShowConditionModal(false);
//           }}
//           onClose={() => setShowConditionModal(false)}
//         />

//  <SubCategoryModal
//   visible={showSpecialSubModal}
//   mainCategory={selectedMainCategory}
//   onClose={() => setShowSpecialSubModal(false)}
// />

//   <ProductSubCategoryModal
//   visible={showProductSubModal}
//   mainCategory={selectedMainCategory}
//   selectedCategory={activeFilters.category || ''}
//   selectedProductType={activeFilters.productType || ''}
//   onClose={() => setShowProductSubModal(false)}
//   onSelect={(category, productType) => {
//     const applySelection = (prev: ProductFilters) => {
//       const base = { ...prev, category, productType };
//       return isVehicleCategory(category, productType)
//         ? base
//         : clearCarFilters(base);
//     };
//     setActiveFilters(applySelection);
//     setTempFilters(applySelection);
//     setShowProductSubModal(false);
//   }}
// />
//       </View>
//     </SafeScreen>
//   );
// };

// export default HomeScreen;
