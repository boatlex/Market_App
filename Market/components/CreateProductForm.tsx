import { View, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { useUpdateProduct } from '../hooks/useUpdateProduct';
import { useCreateProduct, PRODUCT_DETAIL_KEYS } from '../hooks/usecreateProduct';
import { ProductFormFields } from './ProductFormFields';
import { FlatListPickerModal } from './FlatListPickerModal';
import {
    GHANA_DISTRICTS_BY_REGION,
    GHANA_REGIONS,
    LISTING_PRODUCT_CATEGORIES,
    PRODUCT_CONDITIONS,
    SUB_CATEGORIES_BY_CATEGORY,
    getActiveDetailKey,
    ProductDetailKey,
} from '../constants/products';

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

    const { createProductAsync, isCreatingProduct } = useCreateProduct();
    const { updateProductAsync, isUpdatingProduct } = useUpdateProduct();

    const [showRegionModal, setShowRegionModal] = useState(false);
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [showConditionModal, setShowConditionModal] = useState(false);
    const [showDistrictModal, setShowDistrictModal] = useState(false);
    const [showSubCategoryModal, setShowSubCategoryModal] = useState(false);

    const [showDeliveryConfig, setShowDeliveryConfig] = useState(false);
    const [showWarrantyConfig, setShowWarrantyConfig] = useState(false);
    const [showDiscountConfig, setShowDiscountConfig] = useState(false);

    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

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
        subschemaDetails: {},
    });

    const activeDetailKey: ProductDetailKey | null = useMemo(
        () => getActiveDetailKey(formData.category, formData.productType),
        [formData.category, formData.productType]
    );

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
            subschemaDetails: {},
        });
        setImages([]);
        setFieldErrors({});
        setShowDeliveryConfig(false);
        setShowWarrantyConfig(false);
        setShowDiscountConfig(false);
        setShowDistrictModal(false);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setEditingProduct(null);
        resetForm();

        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/my-adds' as any);
        }
    };

    const handleInputChange = (field: string, value: any) => {
        setFieldErrors((prev) => {
            const next = { ...prev };
            delete next[field];
            if (field === 'conditions') delete next.condition;
            if (field === 'maxPrice' || field === 'priceType') delete next.price;
            return next;
        });

        setFormData((prev) => {
            const updated: any = { ...prev, [field]: value };

            if (field === 'region') {
                updated.district = '';
            }

            if (field === 'category') {
                updated.productType = '';
                updated.subschemaDetails = {};
                updated.conditions = [];
                updated.condition = '';
                updated.priceType = 'fixed';
                updated.maxPrice = '';
            }

            if (field === 'productType') {
                const prevKey = getActiveDetailKey(prev.category, prev.productType);
                const nextKey = getActiveDetailKey(prev.category, value);
                if (prevKey !== nextKey) {
                    updated.subschemaDetails = {};
                }
            }

            return updated;
        });
    };

    const handleDetailChange = (detailField: string, value: any) => {
        setFieldErrors((prev) => {
            if (!prev[detailField]) return prev;
            const next = { ...prev };
            delete next[detailField];
            return next;
        });

        setFormData((prev) => ({
            ...prev,
            subschemaDetails: {
                ...prev.subschemaDetails,
                [detailField]: value,
            },
        }));
    };

       const showCrossPlatformAlert = (title: string, message: string, onConfirm?: () => void) => {
        if (Platform.OS === 'web') {
            window.alert(message);
            if (onConfirm) onConfirm();
            return;
        }
        Alert.alert(
            title,
            message,
            onConfirm ? [{ text: 'OK', onPress: onConfirm }] : [{ text: 'OK' }]
        );
    };

    const validateProductForm = (): Record<string, string> => {
        const errors: Record<string, string> = {};
        const isEnterprise = formData.category === 'Enterprise';

        if (!images || images.length === 0) {
            errors.images = 'Please upload at least 1 product photo.';
        }
        if (!formData.name.trim()) {
            errors.name = 'Title is required.';
        }
        if (!formData.category) {
            errors.category = 'Please select a category.';
        }
        if (formData.category && !formData.productType) {
            errors.productType = 'Please select a sub-category.';
        }
        if (activeDetailKey === 'propertyDetails' && !formData.subschemaDetails?.listingType) {
            errors.listingType = 'Please select a property listing type (For Rent / For Sale / Short Stay).';
        }

        if (isEnterprise) {
            if (!formData.conditions || formData.conditions.length === 0) {
                errors.condition = 'Please select at least one condition stocked in your shop.';
            }
        } else if (!formData.condition) {
            errors.condition = 'Please select the item condition.';
        }

        if (formData.priceType === 'range') {
            if (!formData.price || Number(formData.price) <= 0) {
                errors.price = 'Please enter a valid minimum price in GHS.';
            } else if (!formData.maxPrice || Number(formData.maxPrice) <= 0) {
                errors.price = 'Please enter a valid maximum price in GHS.';
            } else if (Number(formData.maxPrice) < Number(formData.price)) {
                errors.price = 'Maximum price cannot be less than minimum price.';
            }
        } else if (formData.priceType !== 'contact') {
            if (!formData.price || Number(formData.price) <= 0) {
                errors.price = 'Please enter a valid price in GHS.';
            }
        }

        if (!formData.description.trim()) {
            errors.description = 'Description is required.';
        }

        const cleanPhone = formData.phoneNumber.trim().replace(/\D/g, '');
        if (!cleanPhone) {
            errors.phoneNumber = 'Phone number is required.';
        } else if (!/^0\d{9}$/.test(cleanPhone)) {
            errors.phoneNumber = 'Phone number must be exactly 10 digits starting with 0 (e.g., 0244000000).';
        }

        if (formData.whatsappNumber && formData.whatsappNumber.trim()) {
            const cleanWhatsapp = formData.whatsappNumber.trim().replace(/\D/g, '');
            if (!/^0\d{9}$/.test(cleanWhatsapp)) {
                errors.whatsappNumber = 'WhatsApp number must be exactly 10 digits starting with 0.';
            }
        }

        if (!formData.region) {
            errors.region = 'Please select a region.';
        }
        if (formData.region && !formData.district) {
            errors.district = 'Please select a district.';
        }
        if (!formData.location.trim()) {
            errors.location = 'Exact location / town is required.';
        }

        return errors;
    };

    const handleSubmit = async () => {
        const errors = validateProductForm();
        if (Object.keys(errors).length > 0) {
            setFieldErrors(errors);
            return;
        }

        setFieldErrors({});

        const isEnterprise = formData.category === 'Enterprise';
        const effectiveConditions = isEnterprise
            ? formData.conditions
            : formData.condition
            ? [formData.condition]
            : [];
        const primaryCondition = effectiveConditions[0] || formData.condition;

        const deliveryPayload =
            showDeliveryConfig && (formData.deliveryFrom || formData.deliveryTo)
                ? {
                      from: formData.deliveryFrom || undefined,
                      to: formData.deliveryTo || undefined,
                  }
                : undefined;

        const dynamicSubschemaPayload =
            activeDetailKey && Object.keys(formData.subschemaDetails).length > 0
                ? { [activeDetailKey]: formData.subschemaDetails }
                : {};

        try {
            if (isEditing && editingProduct?._id) {
                const existingImages = images
                    .filter((img) => img.isRemote)
                    .map((img) => img.uri);
                const newImages = images.filter((img) => !img.isRemote);

                await updateProductAsync({
                    productId: editingProduct._id,
                    name: formData.name,
                    description: formData.description,
                    price: formData.priceType === 'contact' ? '0' : formData.price,
                    maxPrice: formData.priceType === 'range' ? formData.maxPrice : '',
                    priceType: formData.priceType,
                    phoneNumber: formData.phoneNumber,
                    whatsappNumber: formData.whatsappNumber,
                    category: formData.category,
                    productType: formData.productType,
                    condition: primaryCondition,
                    conditions: effectiveConditions,
                    region: formData.region,
                    district: formData.district,
                    location: formData.location,
                    warranty: showWarrantyConfig ? formData.warranty : '',
                    brand: showDiscountConfig ? formData.brand : '',
                    color: showDiscountConfig ? formData.color : '',
                    delivery: deliveryPayload,
                    existingImages,
                    images: newImages,
                    ...dynamicSubschemaPayload,
                });

                showCrossPlatformAlert('Success', 'Product updated successfully!', handleCloseModal);
            } else {
                await createProductAsync({
                    name: formData.name,
                    description: formData.description,
                    price: formData.priceType === 'contact' ? '0' : formData.price,
                    maxPrice: formData.priceType === 'range' ? formData.maxPrice : undefined,
                    priceType: formData.priceType,
                    phoneNumber: formData.phoneNumber,
                    whatsappNumber: formData.whatsappNumber || undefined,
                    category: formData.category,
                    productType: formData.productType,
                    condition: primaryCondition,
                    conditions: effectiveConditions,
                    region: formData.region,
                    district: formData.district,
                    location: formData.location,
                    warranty: showWarrantyConfig ? formData.warranty : undefined,
                    brand: showDiscountConfig ? formData.brand : undefined,
                    color: showDiscountConfig ? formData.color : undefined,
                    delivery: deliveryPayload,
                    images,
                    ...dynamicSubschemaPayload,
                });

                showCrossPlatformAlert(
                    'Submitted',
                    'Product submitted and is pending admin review.',
                    handleCloseModal
                );
            }
        } catch (error: any) {
            const errMsg =
                error?.response?.data?.message ||
                error?.message ||
                'Something went wrong while saving your listing.';
            showCrossPlatformAlert('Error', errMsg);
        }
    };

    const availableDistricts = formData.region
        ? GHANA_DISTRICTS_BY_REGION[
              formData.region as keyof typeof GHANA_DISTRICTS_BY_REGION
          ] || []
        : [];

    const availableSubCategories = formData.category
        ? SUB_CATEGORIES_BY_CATEGORY[
              formData.category as keyof typeof SUB_CATEGORIES_BY_CATEGORY
          ] || []
        : [];

    return (
        <KeyboardAvoidingView
            behavior={Platform.select({ ios: 'padding', default: 'height' })}
            style={{ flex: 1 }}
        >
            <View style={{ flex: 1 }}>
                <ProductFormFields
                    formData={formData}
                    handleInputChange={handleInputChange}
                    handleDetailChange={handleDetailChange}
                    activeDetailKey={activeDetailKey}
                    handleCloseModal={handleCloseModal}
                    fieldErrors={fieldErrors}
                    validationErrors={Object.values(fieldErrors)}
                    clearValidationErrors={() => setFieldErrors({})}
                    images={images}
                    pickImages={pickImages}
                    takePhoto={takePhoto}
                    removeImage={removeImage}
                    showDeliveryConfig={showDeliveryConfig}
                    setShowDeliveryConfig={setShowDeliveryConfig}
                    showWarrantyConfig={showWarrantyConfig}
                    setShowWarrantyConfig={setShowWarrantyConfig}
                    showDiscountConfig={showDiscountConfig}
                    setShowDiscountConfig={setShowDiscountConfig}
                    setShowRegionModal={setShowRegionModal}
                    setShowDistrictModal={setShowDistrictModal}
                    setShowCategoryModal={setShowCategoryModal}
                    setShowSubCategoryModal={setShowSubCategoryModal}
                    setShowConditionModal={setShowConditionModal}
                                     handleSubmit={handleSubmit}
                    isSubmitting={isCreatingProduct || isUpdatingProduct}
                    isEditing={isEditing}
                />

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
                    data={availableDistricts}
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
                    title="Select Sub-Category"
                    data={availableSubCategories}
                    selectedValue={formData.productType}
                    onSelect={(val) => {
                        handleInputChange('productType', val);
                        setShowSubCategoryModal(false);
                    }}
                    onClose={() => setShowSubCategoryModal(false)}
                />

                <FlatListPickerModal
                    visible={showConditionModal}
                    title="Select Condition"
                    data={PRODUCT_CONDITIONS}
                    selectedValue={formData.condition}
                    onSelect={(val) => {
                        handleInputChange('condition', val);
                        handleInputChange('conditions', [val]);
                        setShowConditionModal(false);
                    }}
                    onClose={() => setShowConditionModal(false)}
                />
            </View>
        </KeyboardAvoidingView>
    );
};

export default CreateProductForm;

