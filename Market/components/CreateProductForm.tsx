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
    PRODUCT_CATEGORIES,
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

    const [formData, setFormData] = useState<{
        name: string;
        description: string;
        price: string;
        phoneNumber: string;
        whatsappNumber: string;
        category: string;
        productType: string;
        condition: string;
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
        phoneNumber: '',
        whatsappNumber: '',
        category: '',
        productType: '',
        condition: '',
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

            setFormData({
                name: editingProduct.name || '',
                description: editingProduct.description || '',
                price: String(editingProduct.price || ''),
                phoneNumber: editingProduct.phoneNumber || '',
                whatsappNumber: editingProduct.whatsappNumber || '',
                category: editingProduct.category || '',
                productType: editingProduct.productType || '',
                condition: editingProduct.condition || '',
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
        } else {
            resetForm();
        }
    }, [editingProduct]);

    const resetForm = () => {
        setFormData({
            name: '',
            description: '',
            price: '',
            phoneNumber: '',
            whatsappNumber: '',
            category: '',
            productType: '',
            condition: '',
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
        setFormData((prev) => {
            const updated: any = { ...prev, [field]: value };

            if (field === 'region') {
                updated.district = '';
            }

            if (field === 'category') {
                updated.productType = '';
                updated.subschemaDetails = {};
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

    const handleSubmit = async () => {
        if (
            !formData.name ||
            !formData.price ||
            !formData.region ||
            !formData.condition ||
            !formData.category ||
            !formData.district ||
            !formData.location ||
            !formData.description ||
            !formData.phoneNumber ||
            !formData.productType
        ) {
            showCrossPlatformAlert('Missing Fields', 'Please fill in all required fields.');
            return;
        }

        if (images.length === 0) {
            showCrossPlatformAlert('Missing Images', 'Please upload at least one image.');
            return;
        }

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
                    price: formData.price,
                    phoneNumber: formData.phoneNumber,
                    whatsappNumber: formData.whatsappNumber,
                    category: formData.category,
                    productType: formData.productType,
                    condition: formData.condition,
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
        ? GHANA_DISTRICTS_BY_REGION[formData.region] || []
        : [];

    const availableSubCategories = formData.category
        ? SUB_CATEGORIES_BY_CATEGORY[
        formData.category as keyof typeof SUB_CATEGORIES_BY_CATEGORY
        ] || []
        : [];

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flex: 1 }}
        >
            <View style={{ flex: 1 }}>
                <ProductFormFields
                    formData={formData}
                    handleInputChange={handleInputChange}
                    handleDetailChange={handleDetailChange}
                    activeDetailKey={activeDetailKey}
                    handleCloseModal={handleCloseModal}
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
                    data={PRODUCT_CATEGORIES}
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
                        setShowConditionModal(false);
                    }}
                    onClose={() => setShowConditionModal(false)}
                />
            </View>
        </KeyboardAvoidingView>
    );
};

export default CreateProductForm;






// import { View, KeyboardAvoidingView, Platform, Alert } from 'react-native';
// import React, { useEffect, useState } from 'react';
// import { useRouter } from 'expo-router';
// import { useUpdateProduct } from '../hooks/useUpdateProduct';
// import { useCreateProduct } from '../hooks/usecreateProduct';
// import { ProductFormFields } from './ProductFormFields';
// import { FlatListPickerModal } from './FlatListPickerModal';
// import { CarDetails } from '../types';
// import {
//     GHANA_DISTRICTS_BY_REGION,
//     GHANA_REGIONS,
//     PRODUCT_CATEGORIES,
//     PRODUCT_CONDITIONS,
//     SUB_CATEGORIES_BY_CATEGORY,
// } from '../constants/products';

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

// const isVehicleCategory = (category?: string, productType?: string) => {
//     const combined = `${category || ''} ${productType || ''}`.toLowerCase();
//     return (
//         combined.includes('vehicle') ||
//         combined.includes('car') ||
//         combined.includes('auto') ||
//         combined.includes('motor')
//     );
// };

// const EMPTY_CAR_DETAILS: CarDetails = {
//     model: '',
//     yearOfManufacture: undefined,
//     fuelType: undefined,
//     transmission: undefined,
//     mileage: undefined,
//     engineSize: '',
//     isRegistered: undefined,
//     exchangePossible: false,
//     keyFeatures: [],
// };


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

//     const { createProductAsync, isCreatingProduct } = useCreateProduct();
//     const { updateProductAsync, isUpdatingProduct } = useUpdateProduct();

//     const [showRegionModal, setShowRegionModal] = useState(false);
//     const [showCategoryModal, setShowCategoryModal] = useState(false);
//     const [showConditionModal, setShowConditionModal] = useState(false);
//     const [showDistrictModal, setShowDistrictModal] = useState(false);
//     const [showSubCategoryModal, setShowSubCategoryModal] = useState(false);

//     const [showDeliveryConfig, setShowDeliveryConfig] = useState(false);
//     const [showWarrantyConfig, setShowWarrantyConfig] = useState(false);
//     const [showDiscountConfig, setShowDiscountConfig] = useState(false);

//     const [formData, setFormData] = useState<{
//         name: string;
//         description: string;
//         price: string;
//         phoneNumber: string;
//         whatsappNumber: string;
//         category: string;
//         productType: string;
//         condition: string;
//         region: string;
//         district: string;
//         location: string;
//         warranty: string;
//         brand: string;
//         color: string;
//         deliveryFrom: string;
//         deliveryTo: string;
//         carDetails: CarDetails;
//     }>({
//         name: '',
//         description: '',
//         price: '',
//         phoneNumber: '',
//         whatsappNumber: '',
//         category: '',
//         productType: '',
//         condition: '',
//         region: '',
//         district: '',
//         location: '',
//         warranty: '',
//         brand: '',
//         color: '',
//         deliveryFrom: '',
//         deliveryTo: '',
//         carDetails: { ...EMPTY_CAR_DETAILS },
//     });

//     useEffect(() => {
//         if (editingProduct) {
//             setFormData({
//                 name: editingProduct.name || '',
//                 description: editingProduct.description || '',
//                 price: String(editingProduct.price || ''),
//                 phoneNumber: editingProduct.phoneNumber || '',
//                 whatsappNumber: editingProduct.whatsappNumber || '',
//                 category: editingProduct.category || '',
//                 productType: editingProduct.productType || '',
//                 condition: editingProduct.condition || '',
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
//                 carDetails: editingProduct.carDetails
//                     ? {
//                         model: editingProduct.carDetails.model || '',
//                         yearOfManufacture: editingProduct.carDetails.yearOfManufacture,
//                         fuelType: editingProduct.carDetails.fuelType,
//                         engineSize: editingProduct.carDetails.engineSize || '',
//                         isRegistered: editingProduct.carDetails.isRegistered,
//                         exchangePossible: Boolean(
//                             editingProduct.carDetails.exchangePossible
//                         ),
//                         keyFeatures: editingProduct.carDetails.keyFeatures || [],
//                     }
//                     : { ...EMPTY_CAR_DETAILS },
//             });

//             if (editingProduct.warranty) setShowWarrantyConfig(true);
//             if (editingProduct.brand || editingProduct.color) setShowDiscountConfig(true);
//             if (editingProduct.delivery) setShowDeliveryConfig(true);

//             setImages(
//                 editingProduct.images
//                     ? editingProduct.images.map((img: string) => ({ uri: img, isRemote: true }))
//                     : []
//             );
//         } else {
//             resetForm();
//         }
//     }, [editingProduct]);

//     const resetForm = () => {
//         setFormData({
//             name: '',
//             description: '',
//             price: '',
//             phoneNumber: '',
//             whatsappNumber: '',
//             category: '',
//             productType: '',
//             condition: '',
//             region: '',
//             district: '',
//             location: '',
//             warranty: '',
//             brand: '',
//             color: '',
//             deliveryFrom: '',
//             deliveryTo: '',
//             carDetails: { ...EMPTY_CAR_DETAILS },
//         });
//         setImages([]);
//         setShowDeliveryConfig(false);
//         setShowWarrantyConfig(false);
//         setShowDiscountConfig(false);
//         setShowDistrictModal(false);
//     };

//     const handleCloseModal = () => {
//         setShowModal(false);
//         setEditingProduct(null);
//         resetForm();

//         if (router.canGoBack()) {
//             router.back();
//         } else {
//             router.replace('/my-adds' as any);
//         }
//     };

//     const handleInputChange = (field: string, value: any) => {
//         setFormData((prev) => {
//             const updated: any = { ...prev, [field]: value };
//             if (field === 'region') {
//                 updated.district = '';
//             }
//             if (field === 'category') {
//                 updated.productType = '';
//                 if (!isVehicleCategory(value, '')) {
//                     updated.carDetails = { ...EMPTY_CAR_DETAILS };
//                 }
//             }
//             return updated;
//         });
//     };

//     const showCrossPlatformAlert = (title: string, message: string, onConfirm?: () => void) => {
//         if (Platform.OS === 'web') {
//             window.alert(message);
//             if (onConfirm) onConfirm();
//             return;
//         }
//         Alert.alert(
//             title,
//             message,
//             onConfirm ? [{ text: 'OK', onPress: onConfirm }] : [{ text: 'OK' }]
//         );
//     };

//     const handleSubmit = async () => {
//         if (
//             !formData.name ||
//             !formData.price ||
//             !formData.region ||
//             !formData.condition ||
//             !formData.category ||
//             !formData.district ||
//             !formData.location ||
//             !formData.phoneNumber
//         ) {
//             showCrossPlatformAlert(
//                 'Missing Fields',
//                 'Please fill in all the required fields including Phone Number and District/City.'
//             );
//             return;
//         }

//         const cleanWhatsapp = formData.whatsappNumber.trim().replace(/\s+/g, '');
//         if (cleanWhatsapp && !/^0\d{9}$/.test(cleanWhatsapp)) {
//             showCrossPlatformAlert(
//                 'Invalid WhatsApp Number',
//                 'WhatsApp Number must be 10 digits starting with 0 (e.g., 0244000000).'
//             );
//             return;
//         }

//         const includeCarDetails = isVehicleCategory(formData.category, formData.productType);

//         const finalPayload = {
//             name: formData.name,
//             description: formData.description,
//             price: formData.price,
//             phoneNumber: formData.phoneNumber,
//             whatsappNumber: cleanWhatsapp || undefined,
//             category: formData.category,
//             productType: formData.productType,
//             condition: formData.condition,
//             region: formData.region,
//             district: formData.district,
//             location: formData.location,
//             warranty: showWarrantyConfig && formData.warranty ? formData.warranty : undefined,
//             brand: formData.brand ? formData.brand : undefined,
//             color: formData.color ? formData.color : undefined,
//             carDetails: includeCarDetails ? formData.carDetails : undefined,
//             delivery:
//                 showDeliveryConfig && (formData.deliveryFrom || formData.deliveryTo)
//                     ? {
//                         from: formData.deliveryFrom
//                             ? new Date(
//                                 Date.now() +
//                                 parseInt(formData.deliveryFrom) * 24 * 60 * 60 * 1000
//                             ).toISOString()
//                             : undefined,
//                         to: formData.deliveryTo
//                             ? new Date(
//                                 Date.now() +
//                                 parseInt(formData.deliveryTo) * 24 * 60 * 60 * 1000
//                             ).toISOString()
//                             : undefined,
//                     }
//                     : undefined,
//         };

//         try {
//             let response: any;

//             if (isEditing) {
//                 const retainedRemoteImages = images
//                     .filter((img) => img.isRemote)
//                     .map((img) => img.uri);
//                 const localPicksOnly = images.filter((img) => !img.isRemote);

//                 if (retainedRemoteImages.length + localPicksOnly.length > 3) {
//                     showCrossPlatformAlert('Image Limit', 'Maximum 3 images allowed in total.');
//                     return;
//                 }

//                 response = await updateProductAsync({
//                     productId: editingProduct._id,
//                     ...finalPayload,
//                     images: localPicksOnly,
//                     existingImages: retainedRemoteImages,
//                 });
//             } else {
//                 if (images.length === 0) {
//                     showCrossPlatformAlert('Image Required', 'Please select at least 1 image.');
//                     return;
//                 }
//                 if (images.length > 3) {
//                     showCrossPlatformAlert('Image Limit', 'Maximum 3 images allowed.');
//                     return;
//                 }
//                 response = await createProductAsync({
//                     ...finalPayload,
//                     images,
//                 });
//             }

//             const successMessage =
//                 response?.message ||
//                 (isEditing
//                     ? 'Listing updated and submitted for admin review.'
//                     : 'Listing submitted and is pending admin review before publishing.');

//             showCrossPlatformAlert(
//                 isEditing ? 'Listing Updated' : 'Submitted for Review',
//                 successMessage,
//                 handleCloseModal
//             );
//         } catch (error: any) {
//             const errorMessage =
//                 error?.response?.data?.message || 'Failed to save product listing.';
//             showCrossPlatformAlert('Submission Error', errorMessage);
//         }
//     };

//     const isSubmitting = isCreatingProduct || isUpdatingProduct;
//     const activeDistricts = formData.region
//         ? GHANA_DISTRICTS_BY_REGION[
//         formData.region as keyof typeof GHANA_DISTRICTS_BY_REGION
//         ] || []
//         : [];
//     const activeSubCategories = formData.category
//         ? SUB_CATEGORIES_BY_CATEGORY[
//         formData.category as keyof typeof SUB_CATEGORIES_BY_CATEGORY
//         ] || []
//         : [];

//     if (!showModal) return null;

//     return (
//         <KeyboardAvoidingView
//             behavior={Platform.OS === 'ios' ? 'padding' : undefined}
//             keyboardVerticalOffset={Platform.OS === 'ios' ? 95 : 0}
//             className="flex-1 bg-white"
//         >

//             <ProductFormFields
//                 formData={formData}
//                 handleInputChange={handleInputChange}
//                 images={images}
//                 pickImages={pickImages}
//                 takePhoto={takePhoto}
//                 removeImage={removeImage}
//                 setShowCategoryModal={setShowCategoryModal}
//                 setShowSubCategoryModal={setShowSubCategoryModal}
//                 setShowConditionModal={setShowConditionModal}
//                 setShowRegionModal={setShowRegionModal}
//                 setShowDistrictModal={setShowDistrictModal}
//                 handleSubmit={handleSubmit}
//                 isSubmitting={isSubmitting}
//                 isEditing={isEditing}
//                 showDeliveryConfig={showDeliveryConfig}
//                 setShowDeliveryConfig={setShowDeliveryConfig}
//                 showWarrantyConfig={showWarrantyConfig}
//                 setShowWarrantyConfig={setShowWarrantyConfig}
//                 showDiscountConfig={showDiscountConfig}
//                 setShowDiscountConfig={setShowDiscountConfig}
//                 handleCloseModal={handleCloseModal}
//             />

//             <FlatListPickerModal
//                 visible={showCategoryModal}
//                 title="Select Category"
//                 data={PRODUCT_CATEGORIES}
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
//                 data={activeSubCategories}
//                 selectedValue={formData.productType}
//                 onSelect={(val) => {
//                     handleInputChange('productType', val);
//                     setShowSubCategoryModal(false);
//                 }}
//                 onClose={() => setShowSubCategoryModal(false)}
//             />

//             <FlatListPickerModal
//                 visible={showConditionModal}
//                 title="Select Condition"
//                 data={PRODUCT_CONDITIONS}
//                 selectedValue={formData.condition}
//                 onSelect={(val) => {
//                     handleInputChange('condition', val);
//                     setShowConditionModal(false);
//                 }}
//                 onClose={() => setShowConditionModal(false)}
//             />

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
//                 data={activeDistricts}
//                 selectedValue={formData.district}
//                 onSelect={(val) => {
//                     handleInputChange('district', val);
//                     setShowDistrictModal(false);
//                 }}
//                 onClose={() => setShowDistrictModal(false)}
//             />
//         </KeyboardAvoidingView>
//     );
// };

// export default CreateProductForm;
