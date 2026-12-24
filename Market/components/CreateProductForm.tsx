import { View, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useUpdateProduct } from '../hooks/useUpdateProduct';
import { useCreateProduct, PRODUCT_DETAIL_KEYS } from '../hooks/usecreateProduct';
import { ProductFormFields } from './ProductFormFields';
import { FlatListPickerModal } from './FlatListPickerModal';
import { useAuth } from '../contexts/authContext';
import { usePromoSelection } from '../hooks/usePromoSelection';
import { usePaystackPromo, usePromoQuota, useUnconsumedPromo } from '../hooks/usePaystackPromo';
import { ListingPromoSelector } from './promo/ListingPromoSelecter';
import { isFreePostEligible } from '../constants/promo/promoConfig';
import { BulkOption } from '../types';
import {
    GHANA_DISTRICTS_BY_REGION,
    GHANA_REGIONS,
    LISTING_PRODUCT_CATEGORIES,
    PRODUCT_CONDITIONS,
    SUB_CATEGORIES_BY_CATEGORY,
    getActiveDetailKey,
    ProductDetailKey,
    SUB_SUB_CATEGORIES_BY_SUBCATEGORY,
    GHANA_FOOD_MEASUREMENTS,
    FOOD_CONDITIONS,
} from '../constants/products';
import { PaystackCheckoutModal } from './promo/PaystackCheckoutModal';

interface CreateProductFormProps {
    showModal: boolean;
    setShowModal: (show: boolean) => void;
    editingProduct: any | null;
    setEditingProduct: (product: any | null) => void;
    images: any[];
    setImages: (images: any[]) => void;
    pickImages: () => Promise<void>;
    takePhoto: () => Promise<void>;
    removeImage: (index: number) => void;
}

const CreateProductForm = ({
    showModal,
    setShowModal,
    editingProduct,
    setEditingProduct,
    images,
    setImages,
    pickImages,
    takePhoto,
    removeImage,
}: CreateProductFormProps) => {
    const isEditing = !!editingProduct;
    const router = useRouter();
    const queryClient = useQueryClient();
    const { user } = useAuth();

    const { createProductAsync, isCreatingProduct } = useCreateProduct();
    const { updateProductAsync, isUpdatingProduct } = useUpdateProduct();
    const [showSubSubCategoryModal, setShowSubSubCategoryModal] = useState(false);
    const [showFoodUnitModal, setShowFoodUnitModal] = useState(false);
    const [showRegionModal, setShowRegionModal] = useState(false);
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [showConditionModal, setShowConditionModal] = useState(false);
    const [showDistrictModal, setShowDistrictModal] = useState(false);
    const [showSubCategoryModal, setShowSubCategoryModal] = useState(false);

    const [showDeliveryConfig, setShowDeliveryConfig] = useState(false);
    const [showWarrantyConfig, setShowWarrantyConfig] = useState(false);
    const [showDiscountConfig, setShowDiscountConfig] = useState(false);

    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    // 1. Real formData state first
    const [formData, setFormData] = useState<{
        name: string;
        description: string;
        price: string;
        maxPrice: string;
        priceType: 'fixed' | 'range' | 'contact';
        phoneNumber: string;
        whatsappNumber: string;
        category: string;
        productType: string;
        subSubCategory: string;
        condition: string;
        conditions: string[];
        region: string;
        district: string;
        location: string;
        warranty: string;
        brand: string;
        color: string;
        deliveryFrom: string;
        deliveryTo: string;
        allowsBulk: boolean;
        bulkOptions: BulkOption[];
        subschemaDetails: Record<string, any>;
    }>({
        name: '',
        description: '',
        price: '',
        maxPrice: '',
        priceType: 'fixed',
        phoneNumber: '',
        whatsappNumber: '',
        category: '',
        productType: '',
        subSubCategory: '',
        condition: '',
        conditions: [],
        region: '',
        district: '',
        location: '',
        warranty: '',
        brand: '',
        color: '',
        deliveryFrom: '',
        deliveryTo: '',
        allowsBulk: false,
        bulkOptions: [],
        subschemaDetails: {},
    });

    // 2. Quota query using formData.category
    const { data: promoQuota } = usePromoQuota({
        listingType: 'product',
        category: formData.category,
        excludeListingId: editingProduct?._id || '',
        enabled: showModal && Boolean(formData.category),
    });

    // 3. Free-post eligibility using formData + promoQuota
    const canPostWithoutPaying = useMemo(() => {
        const categoryEligible = isFreePostEligible(
            'product',
            formData.category,
            formData.productType
        );
        if (!categoryEligible) return false;
        if (promoQuota?.none?.isLimitReached) return false;
        return true;
    }, [formData.category, formData.productType, promoQuota?.none?.isLimitReached]);

    // 4. Promo selection, Paystack checkout, and unused credit recovery
    const promo = usePromoSelection('product', canPostWithoutPaying);

    const { payForPromo, isProcessing, checkoutUrl, verifyAndComplete, closeCheckout } =
        usePaystackPromo((reference) => {
            promo.markPromoPaid(reference);
        });

    const { data: unconsumedData } = useUnconsumedPromo(
        'product',
        showModal && !isEditing && !promo.isPromoPaid
    );


    const activeDetailKey: ProductDetailKey | null = useMemo(
        () => getActiveDetailKey(formData.category, formData.productType),
        [formData.category, formData.productType]
    );

    const showNotice = (title: string, message: string) => {
        if (Platform.OS === 'web') {
            window.alert(`${title}\n\n${message}`);
        } else {
            Alert.alert(title, message);
        }
    };

    useEffect(() => {
        if (images && images.length > 0 && fieldErrors.images) {
            setFieldErrors((prev) => {
                const next = { ...prev };
                delete next.images;
                return next;
            });
        }
    }, [images, fieldErrors.images]);

    useEffect(() => {
        if (editingProduct) {
            promo.hydratePromo({
                promoTier: editingProduct.promoTier || 'none',
                promoDays: editingProduct.promoDays || 7,
                isPromoPaid: Boolean(
                    editingProduct.isPromoPaid ||
                    (editingProduct.promoTier && editingProduct.promoTier !== 'none')
                ),
                paymentReference: editingProduct.promoPaymentReference || null,
            });

            const detectedKey = getActiveDetailKey(
                editingProduct.category,
                editingProduct.productType
            );

            let existingDetails: Record<string, any> = {};
            if (detectedKey && editingProduct[detectedKey]) {
                existingDetails = { ...editingProduct[detectedKey] };
            } else {
                for (const key of PRODUCT_DETAIL_KEYS) {
                    if (editingProduct[key] && Object.keys(editingProduct[key]).length > 0) {
                        existingDetails = { ...editingProduct[key] };
                        break;
                    }
                }
            }

            const existingConditions: string[] =
                Array.isArray(editingProduct.conditions) && editingProduct.conditions.length > 0
                    ? editingProduct.conditions
                    : editingProduct.condition
                        ? [editingProduct.condition]
                        : [];

            setFormData({
                name: editingProduct.name || '',
                description: editingProduct.description || '',
                price:
                    editingProduct.price !== undefined && editingProduct.price !== null
                        ? String(editingProduct.price)
                        : '',
                maxPrice:
                    editingProduct.maxPrice !== undefined && editingProduct.maxPrice !== null
                        ? String(editingProduct.maxPrice)
                        : '',
                priceType: editingProduct.priceType || 'fixed',
                phoneNumber: editingProduct.phoneNumber || '',
                whatsappNumber: editingProduct.whatsappNumber || '',
                category: editingProduct.category || '',
                productType: editingProduct.productType || '',
                subSubCategory: editingProduct.subsubCategory || '',
                condition: editingProduct.condition || existingConditions[0] || '',
                conditions: existingConditions,
                region: editingProduct.region || '',
                district: editingProduct.district || '',
                location: editingProduct.location || '',
                warranty: editingProduct.warranty || '',
                brand: editingProduct.brand || '',
                color: editingProduct.color || '',
                deliveryFrom: editingProduct.delivery?.from
                    ? String(editingProduct.delivery.from)
                    : '',
                deliveryTo: editingProduct.delivery?.to
                    ? String(editingProduct.delivery.to)
                    : '',
                allowsBulk: Boolean(editingProduct.allowsBulk),
                bulkOptions: Array.isArray(editingProduct.bulkOptions)
                    ? editingProduct.bulkOptions
                    : [],
                subschemaDetails: existingDetails,
            });

            if (editingProduct.warranty) setShowWarrantyConfig(true);
            if (editingProduct.brand || editingProduct.color) setShowDiscountConfig(true);
            if (editingProduct.delivery) setShowDeliveryConfig(true);
            setImages(
                editingProduct.images
                    ? editingProduct.images.map((img: string) => ({ uri: img, isRemote: true }))
                    : []
            );
            setFieldErrors({});
        } else {
            resetForm();
        }
    }, [editingProduct]);


    // Unused promo credi / cash
    useEffect(() => {
        const credit = unconsumedData?.latestCredit;
        if (!isEditing && credit && !promo.isPromoPaid) {
            promo.hydratePromo({
                promoTier: credit.promoTier,
                promoDays: credit.promoDays,
                isPromoPaid: true,
                paymentReference: credit.reference,
            });
            showNotice(
                'Unused Promo Credit Found',
                `We restored your paid ${credit.promoDays}-day ${credit.promoTier.toUpperCase()} promo (GHS ${credit.amountGhs}). Complete your product details to publish.`
            );
        }
    }, [unconsumedData?.latestCredit?.reference, isEditing, promo.isPromoPaid]);

    const resetForm = () => {
        setFormData({
            name: '',
            description: '',
            price: '',
            maxPrice: '',
            priceType: 'fixed',
            phoneNumber: '',
            whatsappNumber: '',
            category: '',
            productType: '',
            subSubCategory: '',
            condition: '',
            conditions: [],
            region: '',
            district: '',
            location: '',
            warranty: '',
            brand: '',
            color: '',
            deliveryFrom: '',
            deliveryTo: '',
            allowsBulk: false,
            bulkOptions: [],
            subschemaDetails: {},
        });
        setImages([]);
        setFieldErrors({});
        setShowDeliveryConfig(false);
        setShowWarrantyConfig(false);
        setShowDiscountConfig(false);
        promo.clearPromo();
    };

    const handleCloseModal = () => {
        resetForm();
        setEditingProduct(null);
        setShowModal(false);
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/(tabs)');
        }
    };

    // const handleInputChange = (field: string, value: any) => {
    //     setFormData((prev) => {
    //         if (field === 'category') {
    //             return {
    //                 ...prev,
    //                 category: value,
    //                 productType: '',
    //                 subschemaDetails: {},
    //             };
    //         }
    //         if (field === 'productType') {
    //             return {
    //                 ...prev,
    //                 productType: value,
    //                 subschemaDetails: {},
    //             };
    //         }
    //         if (field === 'region') {
    //             return {
    //                 ...prev,
    //                 region: value,
    //                 district: '',
    //             };
    //         }
    //         return {
    //             ...prev,
    //             [field]: value,
    //         };
    //     });

    //     if (fieldErrors[field]) {
    //         setFieldErrors((prev) => {
    //             const next = { ...prev };
    //             delete next[field];
    //             return next;
    //         });
    //     }
    // };

    // const handleSubschemaChange = (detailField: string, value: any) => {
    //     setFormData((prev) => ({
    //         ...prev,
    //         subschemaDetails: {
    //             ...prev.subschemaDetails,
    //             [detailField]: value,
    //         },
    //     }));
    // };

    const handlePaystackPromo = () => {
        if (!promo.selectedPromo || promo.totalPromoCost <= 0) return;

        if (!formData.category) {
            showNotice(
                'Category Required',
                'Please select a product category before paying for a promo package.'
            );
            return;
        }

        payForPromo(
            {
                email: user?.email || '',
                amountGhs: promo.totalPromoCost,
                listingType: 'product',
                category: formData.category,
                ...(editingProduct?._id && { excludeListingId: editingProduct._id }),
                promoTier: promo.selectedPromo.id,
                promoDays: promo.promoDays,
            },
            (reference) => {
                promo.markPromoPaid(reference);
            }
        );
    };

    // const parseNumericInput = (val: string | number | undefined) => {
    //     const cleaned = String(val ?? '').replace(/,/g, '').trim();
    //     return cleaned ? Number(cleaned) : 0;
    // };




    const validationErrors = useMemo(
        () => Object.values(fieldErrors).filter(Boolean),
        [fieldErrors]
    );

    const clearValidationErrors = () => setFieldErrors({});

    const handleInputChange = (field: string, value: any) => {
        setFormData((prev) => {
            if (field === 'category') {
                return {
                    ...prev,
                    category: value,
                    productType: '',
                    subSubCategory: '',
                    condition: '',
                    conditions: [],
                    subschemaDetails: {},
                };
            }
            if (field === 'productType') {
                return {
                    ...prev,
                    productType: value,
                    subSubCategory: '',
                    subschemaDetails: {},
                };
            }
            if (field === 'region') {
                return {
                    ...prev,
                    region: value,
                    district: '',
                };
            }
            return {
                ...prev,
                [field]: value,
            };
        });

        setFieldErrors((prev) => {
            const next = { ...prev };
            delete next[field];
            if (field === 'price' || field === 'priceType') {
                delete next.price;
                delete next.maxPrice;
            }
            if (field === 'conditions') {
                delete next.condition;
            }
            if (field === 'category') {
                delete next.productType;
                delete next.condition;
                delete next.unitOfMeasurement;
            }
            return next;
        });
    };

    const handleSubschemaChange = (detailField: string, value: any) => {
        setFormData((prev) => ({
            ...prev,
            subschemaDetails: {
                ...prev.subschemaDetails,
                [detailField]: value,
            },
        }));

        if (fieldErrors[detailField]) {
            setFieldErrors((prev) => {
                const next = { ...prev };
                delete next[detailField];
                return next;
            });
        }
    };

    const parseNumericInput = (val: string | number | undefined) => {
        const cleaned = String(val ?? '').replace(/,/g, '').trim();
        return cleaned ? Number(cleaned) : 0;
    };

    const validateForm = () => {
        const errors: Record<string, string> = {};

        if (!images || images.length === 0) {
            errors.images = 'Please add at least one product image.';
        }
        if (!formData.name.trim()) {
            errors.name = 'Product title is required.';
        }
        if (!formData.category) {
            errors.category = 'Please select a category.';
        }
        if (!formData.productType) {
            errors.productType = 'Please select a subcategory.';
        }
        if (
            formData.category === 'Foods' &&
            !formData.subschemaDetails?.unitOfMeasurement?.trim()
        ) {
            errors.unitOfMeasurement = 'Please select a unit of measurement.';
        }
        if (formData.category === 'Enterprise') {
            if (!Array.isArray(formData.conditions) || formData.conditions.length === 0) {
                errors.condition = 'Select at least one stocked condition.';
            }
        } else if (!formData.condition?.trim()) {
            errors.condition = 'Please select a condition.';
        }
        if (!formData.description.trim()) {
            errors.description = 'Product description is required.';
        }
        if (formData.priceType !== 'contact') {
            const numericPrice = parseNumericInput(formData.price);
            const numericMaxPrice = parseNumericInput(formData.maxPrice);

            if (!formData.price || Number.isNaN(numericPrice) || numericPrice <= 0) {
                errors.price = 'Please enter a valid price.';
            }
            if (
                formData.priceType === 'range' &&
                (!formData.maxPrice ||
                    Number.isNaN(numericMaxPrice) ||
                    numericMaxPrice <= numericPrice)
            ) {
                errors.maxPrice = 'Max price must be greater than min price.';
            }
        }
        if (!formData.phoneNumber || !/^0\d{9}$/.test(formData.phoneNumber.trim())) {
            errors.phoneNumber = 'Enter a valid 10-digit Ghana phone number.';
        }
        if (
            formData.whatsappNumber &&
            formData.whatsappNumber.trim() !== '' &&
            !/^0\d{9}$/.test(formData.whatsappNumber.trim())
        ) {
            errors.whatsappNumber = 'WhatsApp number must be 10 digits (e.g. 0244000000).';
        }
        if (!formData.region) {
            errors.region = 'Please select a region.';
        }
        if (!formData.district) {
            errors.district = 'Please select a district.';
        }
        if (!formData.location.trim()) {
            errors.location = 'Please enter a town or specific area.';
        }

        setFieldErrors(errors);
        return Object.keys(errors).length === 0;
    };


    const handleSubmit = async () => {
        if (!validateForm()) {
            showNotice('Missing Information', 'Please fill in all highlighted required fields.');
            return;
        }

        if (promo.isPostBlockedByPromo) {
            showNotice(
                'Promo Payment Required',
                `Please complete your GHS ${promo.totalPromoCost} Paystack payment for ${promo.selectedPromo?.title} before posting.`
            );
            return;
        }

        const promoPayload = {
            promoTier: promo.promoTier,
            promoDays: promo.promoTier === 'none' ? 0 : promo.promoDays,
            promoAmount: promo.totalPromoCost,
            promoPaymentReference: promo.paymentReference,
        };

        const validBulkOptions = formData.allowsBulk
            ? formData.bulkOptions.filter((b) => b.quantity >= 2 && b.price > 0)
            : [];

        const { subschemaDetails, deliveryFrom, deliveryTo, ...cleanFormData } = formData;

        const payload: Record<string, any> = {
            ...cleanFormData,
            ...promoPayload,
            price: formData.priceType === 'contact' ? 0 : parseNumericInput(formData.price),
            maxPrice:
                formData.priceType === 'range'
                    ? parseNumericInput(formData.maxPrice)
                    : undefined,
            allowsBulk: Boolean(formData.allowsBulk && validBulkOptions.length > 0),
            bulkOptions: validBulkOptions,
            delivery:
                showDeliveryConfig && (deliveryFrom || deliveryTo)
                    ? {
                        from: parseNumericInput(deliveryFrom),
                        to: parseNumericInput(deliveryTo),
                    }
                    : undefined,
            images,
        };

        if (activeDetailKey && Object.keys(subschemaDetails).length > 0) {
            payload[activeDetailKey] = subschemaDetails;
        }

        try {
            if (isEditing && editingProduct?._id) {
                const res = await updateProductAsync({
                    productId: editingProduct._id,
                    ...payload,
                } as any);
                queryClient.invalidateQueries({ queryKey: ['promo-quota'] });
                showNotice(
                    'Submitted',
                    res?.message ||
                    'Product updated and submitted for admin review before publishing.'
                );
            } else {
                const res = await createProductAsync(payload as any);
                queryClient.invalidateQueries({ queryKey: ['promo-quota'] });
                showNotice(
                    'Submitted',
                    res?.message ||
                    'Product submitted and is pending admin review before publishing.'
                );
            }

            handleCloseModal();
        } catch (error: any) {
            const errMsg =
                error?.response?.data?.message ||
                error?.message ||
                'Something went wrong while saving your product.';
            showNotice('Error', errMsg);
        }
    };

    const isSubmitting = isCreatingProduct || isUpdatingProduct;
    const districtOptions = formData.region
        ? GHANA_DISTRICTS_BY_REGION[formData.region] || []
        : [];
    const subCategoryOptions = formData.category
        ? SUB_CATEGORIES_BY_CATEGORY[
        formData.category as keyof typeof SUB_CATEGORIES_BY_CATEGORY
        ] || []
        : [];


    if (!showModal) return null;



        return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            className="flex-1 bg-white"
        >
            <View className="flex-1">
                <ProductFormFields
                    formData={formData}
                    handleInputChange={handleInputChange}
                    handleDetailChange={handleSubschemaChange}
                    activeDetailKey={activeDetailKey}
                    images={images}
                    pickImages={pickImages}
                    takePhoto={takePhoto}
                    handleCloseModal={handleCloseModal}
                    removeImage={removeImage}
                    setShowCategoryModal={setShowCategoryModal}
                    setShowSubCategoryModal={setShowSubCategoryModal}
                    setShowConditionModal={setShowConditionModal}
                    setShowRegionModal={setShowRegionModal}
                    setShowDistrictModal={setShowDistrictModal}
                    setShowSubSubCategoryModal={setShowSubSubCategoryModal}
                    setShowFoodUnitModal={setShowFoodUnitModal}
                    handleSubmit={handleSubmit}
                    isSubmitting={isSubmitting}
                    isEditing={isEditing}
                    showDeliveryConfig={showDeliveryConfig}
                    setShowDeliveryConfig={setShowDeliveryConfig}
                    showWarrantyConfig={showWarrantyConfig}
                    setShowWarrantyConfig={setShowWarrantyConfig}
                    showDiscountConfig={showDiscountConfig}
                    setShowDiscountConfig={setShowDiscountConfig}
                    fieldErrors={fieldErrors}
                    validationErrors={validationErrors}
                    clearValidationErrors={clearValidationErrors}
                    promoSection={
                        <ListingPromoSelector
                            listingType="product"
                            promoTier={promo.promoTier}
                            promoDays={promo.promoDays}
                            isPromoPaid={promo.isPromoPaid}
                            isProcessingPayment={isProcessing}
                            allowFreePost={canPostWithoutPaying}
                            quota={promoQuota}
                            onSelectTier={promo.selectTier}
                            onClearPromo={promo.clearPromo}
                            onSelectDays={promo.selectDays}
                            onPayPress={handlePaystackPromo}
                        />
                    }
                    isPromoBlocked={promo.isPostBlockedByPromo}
                    promoBlockedAmount={promo.totalPromoCost}
                />
            </View>

            {/* Picker Modals */}
            <FlatListPickerModal
                visible={showRegionModal}
                title="Select Region"
                data={GHANA_REGIONS}
                selectedValue={formData.region}
                onSelect={(val) => {
                    handleInputChange('region', val);
                    setShowRegionModal(false);
                }}
                onClose={() => setShowRegionModal(false)}
            />

            <FlatListPickerModal
                visible={showDistrictModal}
                title="Select District"
                data={districtOptions}
                selectedValue={formData.district}
                onSelect={(val) => {
                    handleInputChange('district', val);
                    setShowDistrictModal(false);
                }}
                onClose={() => setShowDistrictModal(false)}
            />

            <FlatListPickerModal
                visible={showCategoryModal}
                title="Select Category"
                data={LISTING_PRODUCT_CATEGORIES}
                selectedValue={formData.category}
                onSelect={(val) => {
                    handleInputChange('category', val);
                    setShowCategoryModal(false);
                }}
                onClose={() => setShowCategoryModal(false)}
            />

            <FlatListPickerModal
                visible={showSubCategoryModal}
                title="Select Subcategory"
                data={subCategoryOptions}
                selectedValue={formData.productType}
                onSelect={(val) => {
                    handleInputChange('productType', val);
                    setShowSubCategoryModal(false);
                }}
                onClose={() => setShowSubCategoryModal(false)}
            />

            <FlatListPickerModal
                visible={showConditionModal}
                title={formData.category === 'Foods' ? 'Select Food Source / State' : 'Select Condition'}
                data={
                    formData.category === 'Foods'
                        ? [...FOOD_CONDITIONS]
                        : [...PRODUCT_CONDITIONS]
                }
                selectedValue={formData.condition}
                onSelect={(val: string) => {
                    setFormData((prev) => ({
                        ...prev,
                        condition: val,
                        conditions: [val],
                    }));
                    setFieldErrors((prev) => {
                        if (!prev.condition) return prev;
                        const next = { ...prev };
                        delete next.condition;
                        return next;
                    });
                    setShowConditionModal(false);
                }}
                onClose={() => setShowConditionModal(false)}
            />

            {/* Sub-Sub-Category Picker Modal */}
            <FlatListPickerModal
                visible={showSubSubCategoryModal}
                title={`Select ${formData.productType || 'Item'} Type`}
                data={SUB_SUB_CATEGORIES_BY_SUBCATEGORY[formData.productType] || []}
                selectedValue={formData.subSubCategory}
                onSelect={(val: string) => {
                    setFormData((prev) => ({ ...prev, subSubCategory: val }));
                    setShowSubSubCategoryModal(false);
                }}
                onClose={() => setShowSubSubCategoryModal(false)}
            />

            {/* Ghana Food Local Measurement Picker Modal */}
            <FlatListPickerModal
                visible={showFoodUnitModal}
                title="Select Ghana Local Measurement"
                data={[...GHANA_FOOD_MEASUREMENTS]}
                selectedValue={formData.subschemaDetails?.unitOfMeasurement || ''}
                onSelect={(selectedUnit: string) => {
                    setFormData((prev) => ({
                        ...prev,
                        subschemaDetails: {
                            ...prev.subschemaDetails,
                            unitOfMeasurement: selectedUnit,
                        },
                    }));
                    setFieldErrors((prev) => {
                        const next = { ...prev };
                        delete next.unitOfMeasurement;
                        delete next['subschemaDetails.unitOfMeasurement'];
                        return next;
                    });
                    setShowFoodUnitModal(false);
                }}
                onClose={() => setShowFoodUnitModal(false)}
            />

            {/* Paystack In-App Checkout Modal */}
            <PaystackCheckoutModal
                checkoutUrl={checkoutUrl}
                onSuccessRedirect={verifyAndComplete}
                onClose={closeCheckout}
            />
        </KeyboardAvoidingView>
    );
};

export default CreateProductForm;


//     return (
//         <KeyboardAvoidingView
//             behavior={Platform.OS === 'ios' ? 'padding' : undefined}
//             className="flex-1 bg-white"
//         >
//             <View className="flex-1">
//                 <ProductFormFields
//                     formData={formData}
//                     handleInputChange={handleInputChange}
//                     handleDetailChange={handleSubschemaChange}
//                     activeDetailKey={activeDetailKey}
//                     images={images}
//                     pickImages={pickImages}
//                     takePhoto={takePhoto}
//                     handleCloseModal={handleCloseModal}
//                     removeImage={removeImage}
//                     setShowCategoryModal={setShowCategoryModal}
//                     setShowSubCategoryModal={setShowSubCategoryModal}
//                     setShowConditionModal={setShowConditionModal}
//                     setShowRegionModal={setShowRegionModal}
//                     setShowDistrictModal={setShowDistrictModal}
//                     setShowSubSubCategoryModal={setShowSubSubCategoryModal}
//                     setShowFoodUnitModal={setShowFoodUnitModal}
//                     handleSubmit={handleSubmit}
//                     isSubmitting={isSubmitting}
//                     isEditing={isEditing}
//                     showDeliveryConfig={showDeliveryConfig}
//                     setShowDeliveryConfig={setShowDeliveryConfig}
//                     showWarrantyConfig={showWarrantyConfig}
//                     setShowWarrantyConfig={setShowWarrantyConfig}
//                     showDiscountConfig={showDiscountConfig}
//                     setShowDiscountConfig={setShowDiscountConfig}
//                     fieldErrors={fieldErrors}
//                     promoSection={
//                         <ListingPromoSelector
//                             listingType="product"
//                             promoTier={promo.promoTier}
//                             promoDays={promo.promoDays}
//                             isPromoPaid={promo.isPromoPaid}
//                             isProcessingPayment={isProcessing}
//                             allowFreePost={canPostWithoutPaying}
//                             quota={promoQuota}
//                             onSelectTier={promo.selectTier}
//                             onClearPromo={promo.clearPromo}
//                             onSelectDays={promo.selectDays}
//                             onPayPress={handlePaystackPromo}
//                         />
//                     }
//                     isPromoBlocked={promo.isPostBlockedByPromo}
//                     promoBlockedAmount={promo.totalPromoCost}
//                 />
//             </View>

//             {/* Picker Modals */}
//             <FlatListPickerModal
//                 visible={showRegionModal}
//                 title="Select Region"
//                 data={GHANA_REGIONS}
//                 selectedValue={formData.region}
//                 onSelect={(val) => {
//                     handleInputChange('region', val);
//                     setShowRegionModal(false);
//                 }}
//                 onClose={() => setShowRegionModal(false)}
//             />

//             <FlatListPickerModal
//                 visible={showDistrictModal}
//                 title="Select District"
//                 data={districtOptions}
//                 selectedValue={formData.district}
//                 onSelect={(val) => {
//                     handleInputChange('district', val);
//                     setShowDistrictModal(false);
//                 }}
//                 onClose={() => setShowDistrictModal(false)}
//             />

//             <FlatListPickerModal
//                 visible={showCategoryModal}
//                 title="Select Category"
//                 data={LISTING_PRODUCT_CATEGORIES}
//                 selectedValue={formData.category}
//                 onSelect={(val) => {
//                     handleInputChange('category', val);
//                     setShowCategoryModal(false);
//                 }}
//                 onClose={() => setShowCategoryModal(false)}
//             />

//             <FlatListPickerModal
//                 visible={showSubCategoryModal}
//                 title="Select Subcategory"
//                 data={subCategoryOptions}
//                 selectedValue={formData.productType}
//                 onSelect={(val) => {
//                     handleInputChange('productType', val);
//                     setShowSubCategoryModal(false);
//                 }}
//                 onClose={() => setShowSubCategoryModal(false)}
//             />

//             <FlatListPickerModal
//                 visible={showConditionModal}
//                 title={formData.category === 'Foods' ? 'Select Food Source / State' : 'Select Condition'}
//                 data={
//                     formData.category === 'Foods'
//                         ? [...FOOD_CONDITIONS]
//                         : [...PRODUCT_CONDITIONS]
//                 }
//                 selectedValue={formData.condition}
//                 onSelect={(val: string) => {
//                     setFormData((prev) => ({
//                         ...prev,
//                         condition: val,
//                         conditions: [val],
//                     }));
//                     setShowConditionModal(false);
//                 }}
//                 onClose={() => setShowConditionModal(false)}
//             />

//             {/* Sub-Sub-Category Picker Modal */}
//             <FlatListPickerModal
//                 visible={showSubSubCategoryModal}
//                 title={`Select ${formData.productType || 'Item'} Type`}
//                 data={SUB_SUB_CATEGORIES_BY_SUBCATEGORY[formData.productType] || []}
//                 selectedValue={formData.subSubCategory}
//                 onSelect={(val: string) => {
//                     setFormData((prev) => ({ ...prev, subSubCategory: val }));
//                     setShowSubSubCategoryModal(false);
//                 }}
//                 onClose={() => setShowSubSubCategoryModal(false)}
//             />

//             {/* Ghana Food Local Measurement Picker Modal */}
//             <FlatListPickerModal
//                 visible={showFoodUnitModal}
//                 title="Select Ghana Local Measurement"
//                 data={[...GHANA_FOOD_MEASUREMENTS]}
//                 selectedValue={formData.subschemaDetails?.unitOfMeasurement || ''}
//                 onSelect={(selectedUnit: string) => {
//                     setFormData((prev) => ({
//                         ...prev,
//                         subschemaDetails: {
//                             ...prev.subschemaDetails,
//                             unitOfMeasurement: selectedUnit,
//                         },
//                     }));
//                     setFieldErrors((prev) => {
//                         const next = { ...prev };
//                         delete next.unitOfMeasurement;
//                         delete next['subschemaDetails.unitOfMeasurement'];
//                         return next;
//                     });
//                     setShowFoodUnitModal(false);
//                 }}
//                 onClose={() => setShowFoodUnitModal(false)}
//             />

//             {/* Paystack In-App Checkout Modal */}
//             <PaystackCheckoutModal
//                 checkoutUrl={checkoutUrl}
//                 onSuccessRedirect={verifyAndComplete}
//                 onClose={closeCheckout}
//             />
//         </KeyboardAvoidingView>
//     );
// };

// export default CreateProductForm;






// import { View, KeyboardAvoidingView, Platform, Alert } from 'react-native';
// import React, { useEffect, useMemo, useState } from 'react';
// import { useRouter } from 'expo-router';
// import { useUpdateProduct } from '../hooks/useUpdateProduct';
// import { useCreateProduct, PRODUCT_DETAIL_KEYS } from '../hooks/usecreateProduct';
// import { ProductFormFields } from './ProductFormFields';
// import { FlatListPickerModal } from './FlatListPickerModal';
// import { useAuth } from '../contexts/authContext';
// import { usePromoSelection } from '../hooks/usePromoSelection';
// import { usePaystackPromo } from '../hooks/usePaystackPromo';
// import { ListingPromoSelector } from './promo/ListingPromoSelecter';
// import { isFreePostEligible } from '../constants/promo/promoConfig';
// import { BulkOption } from '../types';
// import {
//     GHANA_DISTRICTS_BY_REGION,
//     GHANA_REGIONS,
//     LISTING_PRODUCT_CATEGORIES,
//     PRODUCT_CONDITIONS,
//     SUB_CATEGORIES_BY_CATEGORY,
//     getActiveDetailKey,
//     ProductDetailKey,
//     SUB_SUB_CATEGORIES_BY_SUBCATEGORY,
//     GHANA_FOOD_MEASUREMENTS,
//     FOOD_CONDITIONS,
// } from '../constants/products';
// import { PaystackCheckoutModal } from './promo/PaystackCheckoutModal';

// interface CreateProductFormProps {
//     showModal: boolean;
//     setShowModal: (show: boolean) => void;
//     editingProduct: any | null;
//     setEditingProduct: (product: any | null) => void;
//     images: any[];
//     setImages: (images: any[]) => void;
//     pickImages: () => Promise<void>;
//     takePhoto: () => Promise<void>;
//     removeImage: (index: number) => void;
// }

// const CreateProductForm = ({
//     showModal,
//     setShowModal,
//     editingProduct,
//     setEditingProduct,
//     images,
//     setImages,
//     pickImages,
//     takePhoto,
//     removeImage,
// }: CreateProductFormProps) => {
//     const isEditing = !!editingProduct;
//     const router = useRouter();
//     const { user } = useAuth();

//     const { createProductAsync, isCreatingProduct } = useCreateProduct();
//     const { updateProductAsync, isUpdatingProduct } = useUpdateProduct();

//     // const { payForPromo, isProcessing, checkoutUrl, verifyAndComplete, closeCheckout } =
//     //     usePaystackPromo();

//     const { payForPromo, isProcessing, checkoutUrl, verifyAndComplete, closeCheckout } =
//     usePaystackPromo((reference) => {
//         promo.markPromoPaid(reference);
//     });


//     const [showSubSubCategoryModal, setShowSubSubCategoryModal] = useState(false);
//     const [showFoodUnitModal, setShowFoodUnitModal] = useState(false);
//     const [showRegionModal, setShowRegionModal] = useState(false);
//     const [showCategoryModal, setShowCategoryModal] = useState(false);
//     const [showConditionModal, setShowConditionModal] = useState(false);
//     const [showDistrictModal, setShowDistrictModal] = useState(false);
//     const [showSubCategoryModal, setShowSubCategoryModal] = useState(false);

//     const [showDeliveryConfig, setShowDeliveryConfig] = useState(false);
//     const [showWarrantyConfig, setShowWarrantyConfig] = useState(false);
//     const [showDiscountConfig, setShowDiscountConfig] = useState(false);

//     const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

//     const [formData, setFormData] = useState<{
//         name: string;
//         description: string;
//         price: string;
//         maxPrice: string;
//         priceType: 'fixed' | 'range' | 'contact';
//         phoneNumber: string;
//         whatsappNumber: string;
//         category: string;
//         productType: string;
//         subSubCategory: string;
//         condition: string;
//         conditions: string[];
//         region: string;
//         district: string;
//         location: string;
//         warranty: string;
//         brand: string;
//         color: string;
//         deliveryFrom: string;
//         deliveryTo: string;
//         allowsBulk: boolean;
//         bulkOptions: BulkOption[];
//         subschemaDetails: Record<string, any>;
//     }>({
//         name: '',
//         description: '',
//         price: '',
//         maxPrice: '',
//         priceType: 'fixed',
//         phoneNumber: '',
//         whatsappNumber: '',
//         category: '',
//         productType: '',
//         subSubCategory: '',
//         condition: '',
//         conditions: [],
//         region: '',
//         district: '',
//         location: '',
//         warranty: '',
//         brand: '',
//         color: '',
//         deliveryFrom: '',
//         deliveryTo: '',
//         allowsBulk: false,
//         bulkOptions: [],
//         subschemaDetails: {},
//     });

//     const canPostWithoutPaying = useMemo(
//         () => isFreePostEligible('product', formData.category, formData.productType),
//         [formData.category, formData.productType]
//     );

//     const promo = usePromoSelection('product', canPostWithoutPaying);

//     const activeDetailKey: ProductDetailKey | null = useMemo(
//         () => getActiveDetailKey(formData.category, formData.productType),
//         [formData.category, formData.productType]
//     );

//     const showNotice = (title: string, message: string) => {
//         if (Platform.OS === 'web') {
//             window.alert(`${title}\n\n${message}`);
//         } else {
//             Alert.alert(title, message);
//         }
//     };

//     useEffect(() => {
//         if (images && images.length > 0 && fieldErrors.images) {
//             setFieldErrors((prev) => {
//                 const next = { ...prev };
//                 delete next.images;
//                 return next;
//             });
//         }
//     }, [images, fieldErrors.images]);

//     useEffect(() => {
//         if (editingProduct) {
//             promo.hydratePromo({
//                 promoTier: editingProduct.promoTier || 'none',
//                 promoDays: editingProduct.promoDays || 7,
//                 isPromoPaid: Boolean(
//                     editingProduct.isPromoPaid ||
//                     (editingProduct.promoTier && editingProduct.promoTier !== 'none')
//                 ),
//                 paymentReference: editingProduct.promoPaymentReference || null,
//             });

//             const detectedKey = getActiveDetailKey(
//                 editingProduct.category,
//                 editingProduct.productType
//             );

//             let existingDetails: Record<string, any> = {};
//             if (detectedKey && editingProduct[detectedKey]) {
//                 existingDetails = { ...editingProduct[detectedKey] };
//             } else {
//                 for (const key of PRODUCT_DETAIL_KEYS) {
//                     if (editingProduct[key] && Object.keys(editingProduct[key]).length > 0) {
//                         existingDetails = { ...editingProduct[key] };
//                         break;
//                     }
//                 }
//             }

//             const existingConditions: string[] =
//                 Array.isArray(editingProduct.conditions) && editingProduct.conditions.length > 0
//                     ? editingProduct.conditions
//                     : editingProduct.condition
//                         ? [editingProduct.condition]
//                         : [];

//             setFormData({
//                 name: editingProduct.name || '',
//                 description: editingProduct.description || '',
//                 price:
//                     editingProduct.price !== undefined && editingProduct.price !== null
//                         ? String(editingProduct.price)
//                         : '',
//                 maxPrice:
//                     editingProduct.maxPrice !== undefined && editingProduct.maxPrice !== null
//                         ? String(editingProduct.maxPrice)
//                         : '',
//                 priceType: editingProduct.priceType || 'fixed',
//                 phoneNumber: editingProduct.phoneNumber || '',
//                 whatsappNumber: editingProduct.whatsappNumber || '',
//                 category: editingProduct.category || '',
//                 productType: editingProduct.productType || '',
//                 subSubCategory: editingProduct.subsubCategory || '',
//                 condition: editingProduct.condition || existingConditions[0] || '',
//                 conditions: existingConditions,
//                 region: editingProduct.region || '',
//                 district: editingProduct.district || '',
//                 location: editingProduct.location || '',
//                 warranty: editingProduct.warranty || '',
//                 brand: editingProduct.brand || '',
//                 color: editingProduct.color || '',
//                 deliveryFrom: editingProduct.delivery?.from
//                     ? String(editingProduct.delivery.from)
//                     : '',
//                 deliveryTo: editingProduct.delivery?.to
//                     ? String(editingProduct.delivery.to)
//                     : '',
//                 allowsBulk: Boolean(editingProduct.allowsBulk),
//                 bulkOptions: Array.isArray(editingProduct.bulkOptions)
//                     ? editingProduct.bulkOptions
//                     : [],
//                 subschemaDetails: existingDetails,
//             });

//             if (editingProduct.warranty) setShowWarrantyConfig(true);
//             if (editingProduct.brand || editingProduct.color) setShowDiscountConfig(true);
//             if (editingProduct.delivery) setShowDeliveryConfig(true);
//             setImages(
//                 editingProduct.images
//                     ? editingProduct.images.map((img: string) => ({ uri: img, isRemote: true }))
//                     : []
//             );
//             setFieldErrors({});
//         } else {
//             resetForm();
//         }
//     }, [editingProduct]);

//     const resetForm = () => {
//         setFormData({
//             name: '',
//             description: '',
//             price: '',
//             maxPrice: '',
//             priceType: 'fixed',
//             phoneNumber: '',
//             whatsappNumber: '',
//             category: '',
//             productType: '',
//             subSubCategory: '',
//             condition: '',
//             conditions: [],
//             region: '',
//             district: '',
//             location: '',
//             warranty: '',
//             brand: '',
//             color: '',
//             deliveryFrom: '',
//             deliveryTo: '',
//             allowsBulk: false,
//             bulkOptions: [],
//             subschemaDetails: {},
//         });
//         setImages([]);
//         setFieldErrors({});
//         setShowDeliveryConfig(false);
//         setShowWarrantyConfig(false);
//         setShowDiscountConfig(false);
//         promo.clearPromo();
//     };

//     const handleCloseModal = () => {
//         resetForm();
//         setEditingProduct(null);
//         setShowModal(false);
//         if (router.canGoBack()) {
//             router.back();
//         } else {
//             router.replace('/(tabs)');
//         }
//     };

//     const handleInputChange = (field: string, value: any) => {
//         setFormData((prev) => {
//             if (field === 'category') {
//                 return {
//                     ...prev,
//                     category: value,
//                     productType: '',
//                     subschemaDetails: {},
//                 };
//             }
//             if (field === 'productType') {
//                 return {
//                     ...prev,
//                     productType: value,
//                     subschemaDetails: {},
//                 };
//             }
//             if (field === 'region') {
//                 return {
//                     ...prev,
//                     region: value,
//                     district: '',
//                 };
//             }
//             return {
//                 ...prev,
//                 [field]: value,
//             };
//         });

//         if (fieldErrors[field]) {
//             setFieldErrors((prev) => {
//                 const next = { ...prev };
//                 delete next[field];
//                 return next;
//             });
//         }
//     };

//     const handleSubschemaChange = (detailField: string, value: any) => {
//         setFormData((prev) => ({
//             ...prev,
//             subschemaDetails: {
//                 ...prev.subschemaDetails,
//                 [detailField]: value,
//             },
//         }));
//     };

//     const handlePaystackPromo = () => {
//         if (!promo.selectedPromo || promo.totalPromoCost <= 0) return;

//         payForPromo(
//             {
//                 email: user?.email || '',
//                 amountGhs: promo.totalPromoCost,
//                 listingType: 'product',
//                 promoTier: promo.selectedPromo.id,
//                 promoDays: promo.promoDays,
//             },
//             (reference) => {
//                 promo.markPromoPaid(reference);
//             }
//         );
//     };

//        const parseNumericInput = (val: string | number | undefined) => {
//         const cleaned = String(val ?? '').replace(/,/g, '').trim();
//         return cleaned ? Number(cleaned) : 0;
//     };

//     const validateForm = () => {
//         const errors: Record<string, string> = {};

//         if (!images || images.length === 0) {
//             errors.images = 'Please add at least one product image.';
//         }
//         if (!formData.name.trim()) {
//             errors.name = 'Product title is required.';
//         }
//         if (!formData.description.trim()) {
//             errors.description = 'Product description is required.';
//         }
//         if (!formData.category) {
//             errors.category = 'Please select a category.';
//         }
//         if (!formData.productType) {
//             errors.productType = 'Please select a subcategory.';
//         }
//         if (formData.priceType !== 'contact') {
//             const numericPrice = parseNumericInput(formData.price);
//             const numericMaxPrice = parseNumericInput(formData.maxPrice);

//             if (!formData.price || Number.isNaN(numericPrice) || numericPrice <= 0) {
//                 errors.price = 'Please enter a valid price.';
//             }
//             if (
//                 formData.priceType === 'range' &&
//                 (!formData.maxPrice ||
//                     Number.isNaN(numericMaxPrice) ||
//                     numericMaxPrice <= numericPrice)
//             ) {
//                 errors.maxPrice = 'Max price must be greater than min price.';
//             }
//         }
//         if (!formData.phoneNumber || !/^0\d{9}$/.test(formData.phoneNumber.trim())) {
//             errors.phoneNumber = 'Enter a valid 10-digit Ghana phone number.';
//         }
//         if (!formData.region) {
//             errors.region = 'Please select a region.';
//         }
//         if (!formData.district) {
//             errors.district = 'Please select a district.';
//         }
//         if (!formData.location.trim()) {
//             errors.location = 'Please enter a town or specific area.';
//         }

//         setFieldErrors(errors);
//         return Object.keys(errors).length === 0;
//     };

//     const handleSubmit = async () => {
//         if (!validateForm()) {
//             showNotice('Missing Information', 'Please fill in all highlighted required fields.');
//             return;
//         }

//         if (promo.isPostBlockedByPromo) {
//             showNotice(
//                 'Promo Payment Required',
//                 `Please complete your GHS ${promo.totalPromoCost} Paystack payment for ${promo.selectedPromo?.title} before posting.`
//             );
//             return;
//         }

//         const promoPayload = {
//             promoTier: promo.promoTier,
//             promoDays: promo.promoTier === 'none' ? 0 : promo.promoDays,
//             promoAmount: promo.totalPromoCost,
//             promoPaymentReference: promo.paymentReference,
//         };

//         const validBulkOptions = formData.allowsBulk
//             ? formData.bulkOptions.filter((b) => b.quantity >= 2 && b.price > 0)
//             : [];

//         const { subschemaDetails, deliveryFrom, deliveryTo, ...cleanFormData } = formData;

//         const payload: Record<string, any> = {
//             ...cleanFormData,
//             ...promoPayload,
//             price: formData.priceType === 'contact' ? 0 : parseNumericInput(formData.price),
//             maxPrice:
//                 formData.priceType === 'range'
//                     ? parseNumericInput(formData.maxPrice)
//                     : undefined,
//             allowsBulk: Boolean(formData.allowsBulk && validBulkOptions.length > 0),
//             bulkOptions: validBulkOptions,
//             delivery:
//                 showDeliveryConfig && (deliveryFrom || deliveryTo)
//                     ? {
//                         from: parseNumericInput(deliveryFrom),
//                         to: parseNumericInput(deliveryTo),
//                     }
//                     : undefined,
//             images,
//         };

//         if (activeDetailKey && Object.keys(subschemaDetails).length > 0) {
//             payload[activeDetailKey] = subschemaDetails;
//         }

//         try {
//             if (isEditing && editingProduct?._id) {
//                 const res = await updateProductAsync({
//                     productId: editingProduct._id,
//                     ...payload,
//                 } as any);
//                 showNotice(
//                     'Submitted',
//                     res?.message ||
//                     'Product updated and submitted for admin review before publishing.'
//                 );
//             } else {
//                 const res = await createProductAsync(payload as any);
//                 showNotice(
//                     'Submitted',
//                     res?.message ||
//                     'Product submitted and is pending admin review before publishing.'
//                 );
//             }

//             handleCloseModal();
//         } catch (error: any) {
//             const errMsg =
//                 error?.response?.data?.message ||
//                 error?.message ||
//                 'Something went wrong while saving your product.';
//             showNotice('Error', errMsg);
//         }
//     };

//     const isSubmitting = isCreatingProduct || isUpdatingProduct;
//     const districtOptions = formData.region
//         ? GHANA_DISTRICTS_BY_REGION[formData.region] || []
//         : [];
//     const subCategoryOptions = formData.category
//         ? SUB_CATEGORIES_BY_CATEGORY[
//         formData.category as keyof typeof SUB_CATEGORIES_BY_CATEGORY
//         ] || []
//         : [];

//     if (!showModal) return null;

//     return (
//         <KeyboardAvoidingView
//             behavior={Platform.OS === 'ios' ? 'padding' : undefined}
//             className="flex-1 bg-white"
//         >
//             <View className="flex-1">
//                 <ProductFormFields
//                     formData={formData}
//                     handleInputChange={handleInputChange}
//                     handleDetailChange={handleSubschemaChange}
//                     activeDetailKey={activeDetailKey}
//                     images={images}
//                     pickImages={pickImages}
//                     takePhoto={takePhoto}
//                     handleCloseModal={handleCloseModal}
//                     removeImage={removeImage}
//                     setShowCategoryModal={setShowCategoryModal}
//                     setShowSubCategoryModal={setShowSubCategoryModal}
//                     setShowConditionModal={setShowConditionModal}
//                     setShowRegionModal={setShowRegionModal}
//                     setShowDistrictModal={setShowDistrictModal}
//                     setShowSubSubCategoryModal={setShowSubSubCategoryModal}
//                     setShowFoodUnitModal={setShowFoodUnitModal}
//                     handleSubmit={handleSubmit}
//                     isSubmitting={isSubmitting}
//                     isEditing={isEditing}
//                     showDeliveryConfig={showDeliveryConfig}
//                     setShowDeliveryConfig={setShowDeliveryConfig}
//                     showWarrantyConfig={showWarrantyConfig}
//                     setShowWarrantyConfig={setShowWarrantyConfig}
//                     showDiscountConfig={showDiscountConfig}
//                     setShowDiscountConfig={setShowDiscountConfig}
//                     fieldErrors={fieldErrors}
//                     promoSection={
//                         <ListingPromoSelector
//                             listingType="product"
//                             promoTier={promo.promoTier}
//                             promoDays={promo.promoDays}
//                             isPromoPaid={promo.isPromoPaid}
//                             isProcessingPayment={isProcessing}
//                             allowFreePost={canPostWithoutPaying}
//                             onSelectTier={promo.selectTier}
//                             onClearPromo={promo.clearPromo}
//                             onSelectDays={promo.selectDays}
//                             onPayPress={handlePaystackPromo}
//                         />
//                     }
//                     isPromoBlocked={promo.isPostBlockedByPromo}
//                     promoBlockedAmount={promo.totalPromoCost}
//                 />
//             </View>

//             {/* Picker Modals */}
//             <FlatListPickerModal
//                 visible={showRegionModal}
//                 title="Select Region"
//                 data={GHANA_REGIONS}
//                 selectedValue={formData.region}
//                 onSelect={(val) => {
//                     handleInputChange('region', val);
//                     setShowRegionModal(false);
//                 }}
//                 onClose={() => setShowRegionModal(false)}
//             />

//             <FlatListPickerModal
//                 visible={showDistrictModal}
//                 title="Select District"
//                 data={districtOptions}
//                 selectedValue={formData.district}
//                 onSelect={(val) => {
//                     handleInputChange('district', val);
//                     setShowDistrictModal(false);
//                 }}
//                 onClose={() => setShowDistrictModal(false)}
//             />

//             <FlatListPickerModal
//                 visible={showCategoryModal}
//                 title="Select Category"
//                 data={LISTING_PRODUCT_CATEGORIES}
//                 selectedValue={formData.category}
//                 onSelect={(val) => {
//                     handleInputChange('category', val);
//                     setShowCategoryModal(false);
//                 }}
//                 onClose={() => setShowCategoryModal(false)}
//             />

//             <FlatListPickerModal
//                 visible={showSubCategoryModal}
//                 title="Select Subcategory"
//                 data={subCategoryOptions}
//                 selectedValue={formData.productType}
//                 onSelect={(val) => {
//                     handleInputChange('productType', val);
//                     setShowSubCategoryModal(false);
//                 }}
//                 onClose={() => setShowSubCategoryModal(false)}
//             />

//             <FlatListPickerModal
//                 visible={showConditionModal}
//                 title={formData.category === 'Foods' ? 'Select Food Source / State' : 'Select Condition'}
//                 data={
//                     formData.category === 'Foods'
//                         ? [...FOOD_CONDITIONS]
//                         : [...PRODUCT_CONDITIONS]
//                 }
//                 selectedValue={formData.condition}
//                 onSelect={(val: string) => {
//                     setFormData((prev) => ({
//                         ...prev,
//                         condition: val,
//                         conditions: [val],
//                     }));
//                     setShowConditionModal(false);
//                 }}
//                 onClose={() => setShowConditionModal(false)}
//             />

//             {/* Sub-Sub-Category Picker Modal */}
//             <FlatListPickerModal
//                 visible={showSubSubCategoryModal}
//                 title={`Select ${formData.productType || 'Item'} Type`}
//                 data={SUB_SUB_CATEGORIES_BY_SUBCATEGORY[formData.productType] || []}
//                 selectedValue={formData.subSubCategory}
//                 onSelect={(val: string) => {
//                     setFormData((prev) => ({ ...prev, subSubCategory: val }));
//                     setShowSubSubCategoryModal(false);
//                 }}
//                 onClose={() => setShowSubSubCategoryModal(false)}
//             />

//             {/* Ghana Food Local Measurement Picker Modal */}
//             <FlatListPickerModal
//                 visible={showFoodUnitModal}
//                 title="Select Ghana Local Measurement"
//                 data={[...GHANA_FOOD_MEASUREMENTS]}
//                 selectedValue={formData.subschemaDetails?.unitOfMeasurement || ''}
//                 onSelect={(selectedUnit: string) => {
//                     setFormData((prev) => ({
//                         ...prev,
//                         subschemaDetails: {
//                             ...prev.subschemaDetails,
//                             unitOfMeasurement: selectedUnit,
//                         },
//                     }));
//                     setFieldErrors((prev) => {
//                         const next = { ...prev };
//                         delete next.unitOfMeasurement;
//                         delete next['subschemaDetails.unitOfMeasurement'];
//                         return next;
//                     });
//                     setShowFoodUnitModal(false);
//                 }}
//                 onClose={() => setShowFoodUnitModal(false)}
//             />



//             {/* Paystack In-App Checkout Modal */}
//             <PaystackCheckoutModal
//                 checkoutUrl={checkoutUrl}
//                 onSuccessRedirect={verifyAndComplete}
//                 onClose={closeCheckout}
//             />

//         </KeyboardAvoidingView>
//     );
// };

// export default CreateProductForm;