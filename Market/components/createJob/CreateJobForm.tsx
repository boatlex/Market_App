import {
    View,
    Modal,
    KeyboardAvoidingView,
    Platform,
    Alert,
    Text,
    TouchableOpacity,
} from 'react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { useUpdateJob } from '../../hooks/useUpdateJob';
import { useCreateJob } from '../../hooks/useCreateJob';
import { CreateJobFormFields } from '../createJob/CreateJobFormFields';
import { validateJobForm } from '../createJob/ValidateJobForm';
import { Ionicons } from '@expo/vector-icons';
import FlatListPickerModal from '../FlatListPickerModal';
import { useAuth } from '../../contexts/authContext';
import { usePromoSelection } from '../../hooks/usePromoSelection';
import { usePaystackPromo, usePromoQuota, useUnconsumedPromo } from '../../hooks/usePaystackPromo';
import { ListingPromoSelector } from '../promo/ListingPromoSelecter';
import { PaystackCheckoutModal } from '../promo/PaystackCheckoutModal';
import {
    GHANA_DISTRICTS_BY_REGION,
    GHANA_REGIONS,
    JOB_CATEGORIES,
    WORK_MODE,
    JOB_TYPES,
} from '../../constants/createJobs';

type WorkModeType = typeof WORK_MODE[number];

const jobTypeOptions = Array.isArray(JOB_TYPES)
    ? JOB_TYPES.map((item: any) =>
        typeof item === 'string' ? item : item?.value || item?.label || String(item)
    )
    : [];

const workModeOptions = Array.isArray(WORK_MODE)
    ? WORK_MODE.map((item: any) =>
        typeof item === 'string' ? item : item?.value || item?.label || String(item)
    )
    : [];

interface CreateJobFormProps {
    showModal: boolean;
    setShowModal: (show: boolean) => void;
    editingJob: any | null;
    setEditingJob: (job: any | null) => void;
    images: any[];
    setImages: (images: any[]) => void;
    pickImages: () => Promise<void>;
    takePhoto: () => Promise<void>;
    removeImage: (index: number) => void;
}

export const CreateJobForm = ({
    showModal,
    setShowModal,
    editingJob,
    setEditingJob,
    images,
    setImages,
    pickImages,
    takePhoto,
    removeImage,
}: CreateJobFormProps) => {
    const isEditing = !!editingJob;
    const router = useRouter();
    const { user } = useAuth();

    const { createJobAsync, isCreatingJob } = useCreateJob();
    const { updateJobAsync, isUpdatingJob } = useUpdateJob();

    const { data: unconsumedData } = useUnconsumedPromo('job', showModal && !isEditing);

    const { data: promoQuota } = usePromoQuota({
        listingType: 'job',
        excludeListingId: editingJob?._id || '',
        enabled: showModal,
    });

    const canPostWithoutPaying = useMemo(
        () => !promoQuota?.none?.isLimitReached,
        [promoQuota?.none?.isLimitReached]
    );

    const promo = usePromoSelection('job', canPostWithoutPaying);
    const { payForPromo, isProcessing, checkoutUrl, verifyAndComplete, closeCheckout } =
        usePaystackPromo((reference) => {
            promo.markPromoPaid(reference);
        });

    const [showRegionModal, setShowRegionModal] = useState(false);
    const [showDistrictModal, setShowDistrictModal] = useState(false);
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [showWorkModeModal, setShowWorkModeModal] = useState(false);
    const [showJobTypeModal, setShowJobTypeModal] = useState(false);
    const [showCalendarModal, setShowCalendarModal] = useState(false);
    const [currentCalendarDate, setCurrentCalendarDate] = useState(new Date());

    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    const validationErrors = useMemo(
        () => Object.values(fieldErrors).filter(Boolean),
        [fieldErrors]
    );

    const clearValidationErrors = () => setFieldErrors({});

    const [formData, setFormData] = useState({
        companyName: '',
        title: '',
        description: '',
        category: '',
        jobType: '',
        workMode: 'On-site' as WorkModeType,
        currency: 'GHS',
        salaryMin: '',
        salaryMax: '',
        salaryPeriod: 'monthly',
        phoneNumber: '',
        emailForApplications: '',
        region: '',
        district: '',
        location: '',
        requirements: '',
        responsibilities: '',
        benefits: '',
        applicationDeadline: '',
    });

    const showNotice = (title: string, message: string) => {
        if (Platform.OS === 'web') {
            window.alert(`${title}\n\n${message}`);
        } else {
            Alert.alert(title, message);
        }
    };

    // Clear image error immediately once a banner image is selected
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
        if (editingJob) {
            promo.hydratePromo({
                promoTier: editingJob.promoTier || 'none',
                promoDays: editingJob.promoDays || 7,
                isPromoPaid: Boolean(
                    editingJob.isPromoPaid ||
                    (editingJob.promoTier && editingJob.promoTier !== 'none')
                ),
                paymentReference: editingJob.promoPaymentReference || null,
            });

            setFormData({
                companyName: editingJob.companyName || '',
                title: editingJob.title || '',
                description: editingJob.description || '',
                category: editingJob.category || '',
                jobType: editingJob.jobType || '',
                workMode: editingJob.workMode || 'On-site',
                currency: editingJob.salary?.currency || 'GHS',
                salaryMin: editingJob.salary?.min ? String(editingJob.salary.min) : '',
                salaryMax: editingJob.salary?.max ? String(editingJob.salary.max) : '',
                salaryPeriod: editingJob.salary?.period || 'monthly',
                phoneNumber: editingJob.phoneNumber || '',
                emailForApplications: editingJob.emailForApplications || '',
                region: editingJob.region || '',
                district: editingJob.district || '',
                location: editingJob.location || '',
                requirements: editingJob.requirements ? editingJob.requirements.join('\n') : '',
                responsibilities: editingJob.responsibilities
                    ? editingJob.responsibilities.join('\n')
                    : '',
                benefits: editingJob.benefits ? editingJob.benefits.join('\n') : '',
                applicationDeadline: editingJob.applicationDeadline || '',
            });

            setImages(editingJob.jobImage ? [{ uri: editingJob.jobImage, isRemote: true }] : []);
            setFieldErrors({});
        } else {
            resetForm();
        }
    }, [editingJob]);

    // Restore paid, unconsumed 'job' promo credit if app closed before submitting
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
                `We restored your paid ${credit.promoDays}-day ${credit.promoTier.toUpperCase()} promo (GHS ${credit.amountGhs}). Complete your job details to publish.`
            );
        }
    }, [unconsumedData?.latestCredit?.reference, isEditing, promo.isPromoPaid]);

    const resetForm = () => {
        setFormData({
            companyName: '',
            title: '',
            description: '',
            category: '',
            jobType: '',
            workMode: 'On-site',
            currency: 'GHS',
            salaryMin: '',
            salaryMax: '',
            salaryPeriod: 'monthly',
            phoneNumber: '',
            emailForApplications: '',
            region: '',
            district: '',
            location: '',
            requirements: '',
            responsibilities: '',
            benefits: '',
            applicationDeadline: '',
        });
        setImages([]);
        setFieldErrors({});
        promo.clearPromo();
        setShowDistrictModal(false);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setEditingJob(null);
        resetForm();

        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/my-jobs' as any);
        }
    };

    const handleInputChange = (field: string, value: string) => {
        setFormData((prev) => {
            const updated = { ...prev, [field]: value };
            if (field === 'region') {
                updated.district = '';
            }
            return updated;
        });

        setFieldErrors((prev) => {
            if (!prev[field] && !(field === 'salaryMin' && prev.salaryMax)) {
                return prev;
            }
            const next = { ...prev };
            delete next[field];
            if (field === 'salaryMin') {
                delete next.salaryMax;
            }
            return next;
        });
    };

    const handlePaystackPromo = () => {
        if (!promo.selectedPromo || promo.totalPromoCost <= 0) return;

        payForPromo(
            {
                email: user?.email || '',
                amountGhs: promo.totalPromoCost,
                listingType: 'job',
                ...(editingJob?._id && { excludeListingId: editingJob._id }),
                promoTier: promo.selectedPromo.id,
                promoDays: promo.promoDays,
            },
            (reference) => {
                promo.markPromoPaid(reference);
            }
        );
    };

    const handleSubmit = async () => {
        const errors = validateJobForm(formData, images, !isEditing);
        if (Object.keys(errors).length > 0) {
            setFieldErrors(errors);
            return;
        }

        setFieldErrors({});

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

        const parseNumericInput = (val: string | number | undefined) => {
            const cleaned = String(val ?? '').replace(/,/g, '').trim();
            return cleaned ? Number(cleaned) : 0;
        };

        const cleanSalaryMin = parseNumericInput(formData.salaryMin);
        const cleanSalaryMax = parseNumericInput(formData.salaryMax);

        const finalPayload = {
            companyName: formData.companyName,
            title: formData.title,
            description: formData.description,
            category: formData.category,
            jobType: formData.jobType,
            workMode: formData.workMode,
            salary: {
                currency: formData.currency,
                min: cleanSalaryMin,
                max: cleanSalaryMax,
                period: formData.salaryPeriod,
            },
            phoneNumber: formData.phoneNumber || undefined,
            emailForApplications: formData.emailForApplications || undefined,
            region: formData.region,
            district: formData.district,
            location: formData.location,
            requirements: formData.requirements
                ? formData.requirements.split('\n').filter((r) => r.trim() !== '')
                : [],
            responsibilities: formData.responsibilities
                ? formData.responsibilities.split('\n').filter((r) => r.trim() !== '')
                : [],
            benefits: formData.benefits
                ? formData.benefits.split('\n').filter((b) => b.trim() !== '')
                : [],
            applicationDeadline: formData.applicationDeadline || undefined,
            ...promoPayload,
        };

        try {
            if (isEditing) {
                const remoteImage = images.find((img) => img.isRemote);
                const localPick = images.find((img) => !img.isRemote);
                const selectedImage = localPick || remoteImage;

                await updateJobAsync({
                    _id: editingJob._id,
                    ...finalPayload,
                    salaryMin: cleanSalaryMin,
                    salaryMax: cleanSalaryMax,
                    currency: formData.currency,
                    salaryPeriod: formData.salaryPeriod,
                    jobImage: selectedImage
                        ? {
                            uri: selectedImage.uri,
                            isRemote: !!selectedImage.isRemote,
                            type: selectedImage.type,
                            name: selectedImage.name,
                            file: selectedImage.file,
                        }
                        : undefined,
                });
                showNotice('Success', 'Job vacancy updated successfully!');
            } else {
                const localPick = images.find((img) => !img.isRemote);
                if (!localPick) {
                    setFieldErrors({ images: 'Please upload a company banner or job image.' });
                    return;
                }

                await createJobAsync({
                    ...finalPayload,
                    jobImage: {
                        uri: localPick.uri,
                        type: localPick.type,
                        name: localPick.name,
                        file: localPick.file,
                    },
                });
                showNotice('Success', 'Job vacancy created successfully!');
            }

            handleCloseModal();
        } catch (error: any) {
            const errMsg =
                error?.response?.data?.message ||
                error?.message ||
                'Something went wrong while saving your job.';
            showNotice('Error', errMsg);
        }
    };

    const isSubmitting = isCreatingJob || isUpdatingJob;
    const districtOptions = formData.region
        ? GHANA_DISTRICTS_BY_REGION[formData.region as keyof typeof GHANA_DISTRICTS_BY_REGION] || []
        : [];

    const daysInMonth = new Date(
        currentCalendarDate.getFullYear(),
        currentCalendarDate.getMonth() + 1,
        0
    ).getDate();
    const firstDayOfMonth = new Date(
        currentCalendarDate.getFullYear(),
        currentCalendarDate.getMonth(),
        1
    ).getDay();

    const handleSelectCalendarDate = (day: number) => {
        const selected = new Date(
            currentCalendarDate.getFullYear(),
            currentCalendarDate.getMonth(),
            day
        );
        const formatted = selected.toISOString().split('T')[0];
        handleInputChange('applicationDeadline', formatted);
        setShowCalendarModal(false);
    };

    if (!showModal) return null;

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            className="flex-1 bg-white"
        >
            <View className="flex-1">
                <CreateJobFormFields
                    formData={formData}
                    handleInputChange={handleInputChange}
                    images={images}
                    pickImages={pickImages}
                    takePhoto={takePhoto}
                    removeImage={removeImage}
                    handleSubmit={handleSubmit}
                    handleClose={handleCloseModal}
                    isSubmitting={isSubmitting}
                    fieldErrors={fieldErrors}
                    validationErrors={validationErrors}
                    clearValidationErrors={clearValidationErrors}
                    setShowRegionModal={setShowRegionModal}
                    setShowDistrictModal={setShowDistrictModal}
                    setShowCategoryModal={setShowCategoryModal}
                    setShowWorkModeModal={setShowWorkModeModal}
                    setShowJobTypeModal={setShowJobTypeModal}
                    setShowCalendarModal={setShowCalendarModal}
                    promoSection={
                        <ListingPromoSelector
                            listingType="job"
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

            {/* Region Picker */}
            <FlatListPickerModal
                visible={showRegionModal}
                title="Select Region"
                data={GHANA_REGIONS}
                selectedValue={formData.region}
                onSelect={(val: string) => {
                    handleInputChange('region', val);
                    setShowRegionModal(false);
                }}
                onClose={() => setShowRegionModal(false)}
            />

            {/* District Picker */}
            <FlatListPickerModal
                visible={showDistrictModal}
                title="Select District"
                data={districtOptions}
                selectedValue={formData.district}
                onSelect={(val: string) => {
                    handleInputChange('district', val);
                    setShowDistrictModal(false);
                }}
                onClose={() => setShowDistrictModal(false)}
            />

            {/* Category Picker */}
            <FlatListPickerModal
                visible={showCategoryModal}
                title="Select Job Category"
                data={JOB_CATEGORIES}
                selectedValue={formData.category}
                onSelect={(val: string) => {
                    handleInputChange('category', val);
                    setShowCategoryModal(false);
                }}
                onClose={() => setShowCategoryModal(false)}
            />

            {/* Work Mode Picker */}
            <FlatListPickerModal
                visible={showWorkModeModal}
                title="Select Work Mode"
                data={workModeOptions}
                selectedValue={formData.workMode}
                onSelect={(val: string) => {
                    handleInputChange('workMode', val);
                    setShowWorkModeModal(false);
                }}
                onClose={() => setShowWorkModeModal(false)}
            />

            {/* Job Type Picker */}
            <FlatListPickerModal
                visible={showJobTypeModal}
                title="Select Job Type"
                data={jobTypeOptions}
                selectedValue={formData.jobType}
                onSelect={(val: string) => {
                    handleInputChange('jobType', val);
                    setShowJobTypeModal(false);
                }}
                              onClose={() => setShowJobTypeModal(false)}
            />

            {/* Paystack In-App Checkout Modal */}
            <PaystackCheckoutModal
                checkoutUrl={checkoutUrl}
                onSuccessRedirect={verifyAndComplete}
                onClose={closeCheckout}
            />

            {/* Application Deadline Calendar Modal */}
            {showCalendarModal && (
                <Modal
                    visible={showCalendarModal}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setShowCalendarModal(false)}
                >
                    <View className="flex-1 justify-center items-center bg-black/50 px-5">
                        <View className="bg-white rounded-3xl w-full p-5 shadow-xl">
                            <View className="flex-row justify-between items-center mb-4">
                                <TouchableOpacity
                                    onPress={() =>
                                        setCurrentCalendarDate(
                                            new Date(
                                                currentCalendarDate.getFullYear(),
                                                currentCalendarDate.getMonth() - 1,
                                                1
                                            )
                                        )
                                    }
                                    className="p-2 bg-gray-100 rounded-full"
                                >
                                    <Ionicons name="chevron-back" size={18} color="#374151" />
                                </TouchableOpacity>

                                <Text className="text-base font-bold text-gray-900">
                                    {currentCalendarDate.toLocaleDateString('en-US', {
                                        month: 'long',
                                        year: 'numeric',
                                    })}
                                </Text>

                                <TouchableOpacity
                                    onPress={() =>
                                        setCurrentCalendarDate(
                                            new Date(
                                                currentCalendarDate.getFullYear(),
                                                currentCalendarDate.getMonth() + 1,
                                                1
                                            )
                                        )
                                    }
                                    className="p-2 bg-gray-100 rounded-full"
                                >
                                    <Ionicons name="chevron-forward" size={18} color="#374151" />
                                </TouchableOpacity>
                            </View>

                            <View className="flex-row flex-wrap">
                                {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
                                    <View key={`empty-${idx}`} className="w-[14.28%] h-10" />
                                ))}
                                {Array.from({ length: daysInMonth }).map((_, idx) => {
                                    const day = idx + 1;
                                    return (
                                        <TouchableOpacity
                                            key={day}
                                            onPress={() => handleSelectCalendarDate(day)}
                                            className="w-[14.28%] h-10 items-center justify-center rounded-full active:bg-blue-100"
                                        >
                                            <Text className="text-gray-800 font-medium text-sm">
                                                {day}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>

                            <TouchableOpacity
                                onPress={() => setShowCalendarModal(false)}
                                className="mt-4 py-2.5 bg-gray-100 rounded-xl items-center"
                            >
                                <Text className="text-gray-700 font-bold text-sm">Cancel</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Modal>
            )}
        </KeyboardAvoidingView>
    );
};

export default CreateJobForm;





// import {
//     View,
//     Modal,
//     KeyboardAvoidingView,
//     Platform,
//     Alert,
//     Text,
//     TouchableOpacity,
// } from 'react-native';
// import React, { useEffect, useMemo, useState } from 'react';
// import { useRouter } from 'expo-router';
// import { useUpdateJob } from '../../hooks/useUpdateJob';
// import { useCreateJob } from '../../hooks/useCreateJob';
// import { CreateJobFormFields } from '../createJob/CreateJobFormFields';
// import { Ionicons } from '@expo/vector-icons';
// import FlatListPickerModal from '../FlatListPickerModal';
// import { useAuth } from '../../contexts/authContext';
// import { usePromoSelection } from '../../hooks/usePromoSelection';
// import { usePaystackPromo, usePromoQuota, useUnconsumedPromo } from '../../hooks/usePaystackPromo';
// import { ListingPromoSelector } from '../promo/ListingPromoSelecter';
// import { PaystackCheckoutModal } from '../promo/PaystackCheckoutModal';
// import {
//     GHANA_DISTRICTS_BY_REGION,
//     GHANA_REGIONS,
//     JOB_CATEGORIES,
//     WORK_MODE,
//     JOB_TYPES,
// } from '../../constants/createJobs';

// type WorkModeType = typeof WORK_MODE[number];

// const jobTypeOptions = Array.isArray(JOB_TYPES)
//     ? JOB_TYPES.map((item: any) =>
//         typeof item === 'string' ? item : item?.value || item?.label || String(item)
//     )
//     : [];

// const workModeOptions = Array.isArray(WORK_MODE)
//     ? WORK_MODE.map((item: any) =>
//         typeof item === 'string' ? item : item?.value || item?.label || String(item)
//     )
//     : [];

// interface CreateJobFormProps {
//     showModal: boolean;
//     setShowModal: (show: boolean) => void;
//     editingJob: any | null;
//     setEditingJob: (job: any | null) => void;
//     images: any[];
//     setImages: (images: any[]) => void;
//     pickImages: () => Promise<void>;
//     takePhoto: () => Promise<void>;
//     removeImage: (index: number) => void;
// }

// export const CreateJobForm = ({
//     showModal,
//     setShowModal,
//     editingJob,
//     setEditingJob,
//     images,
//     setImages,
//     pickImages,
//     takePhoto,
//     removeImage,
// }: CreateJobFormProps) => {
//     const isEditing = !!editingJob;
//     const router = useRouter();
//     const { user } = useAuth();

//     const { createJobAsync, isCreatingJob } = useCreateJob();
//     const { updateJobAsync, isUpdatingJob } = useUpdateJob();

//     const { data: unconsumedData } = useUnconsumedPromo('job', showModal && !isEditing);


//     const { data: promoQuota } = usePromoQuota({
//         listingType: 'job',
//         excludeListingId: editingJob?._id || '',
//         enabled: showModal,
//     });

//     const canPostWithoutPaying = useMemo(
//         () => !promoQuota?.none?.isLimitReached,
//         [promoQuota?.none?.isLimitReached]
//     );

//     const promo = usePromoSelection('job', canPostWithoutPaying);
//     const { payForPromo, isProcessing, checkoutUrl, verifyAndComplete, closeCheckout } =
//         usePaystackPromo((reference) => {
//             promo.markPromoPaid(reference);
//         });

//     const [showRegionModal, setShowRegionModal] = useState(false);
//     const [showDistrictModal, setShowDistrictModal] = useState(false);
//     const [showCategoryModal, setShowCategoryModal] = useState(false);
//     const [showWorkModeModal, setShowWorkModeModal] = useState(false);
//     const [showJobTypeModal, setShowJobTypeModal] = useState(false);
//     const [showCalendarModal, setShowCalendarModal] = useState(false);
//     const [currentCalendarDate, setCurrentCalendarDate] = useState(new Date());

//     const [formData, setFormData] = useState({
//         companyName: '',
//         title: '',
//         description: '',
//         category: '',
//         jobType: '',
//         workMode: 'On-site' as WorkModeType,
//         currency: 'GHS',
//         salaryMin: '',
//         salaryMax: '',
//         salaryPeriod: 'monthly',
//         phoneNumber: '',
//         emailForApplications: '',
//         region: '',
//         district: '',
//         location: '',
//         requirements: '',
//         responsibilities: '',
//         benefits: '',
//         applicationDeadline: '',
//     });

//     const showNotice = (title: string, message: string) => {
//         if (Platform.OS === 'web') {
//             window.alert(`${title}\n\n${message}`);
//         } else {
//             Alert.alert(title, message);
//         }
//     };

//     useEffect(() => {
//         if (editingJob) {
//             promo.hydratePromo({
//                 promoTier: editingJob.promoTier || 'none',
//                 promoDays: editingJob.promoDays || 7,
//                 isPromoPaid: Boolean(
//                     editingJob.isPromoPaid ||
//                     (editingJob.promoTier && editingJob.promoTier !== 'none')
//                 ),
//                 paymentReference: editingJob.promoPaymentReference || null,
//             });

//             setFormData({
//                 companyName: editingJob.companyName || '',
//                 title: editingJob.title || '',
//                 description: editingJob.description || '',
//                 category: editingJob.category || '',
//                 jobType: editingJob.jobType || '',
//                 workMode: editingJob.workMode || 'On-site',
//                 currency: editingJob.salary?.currency || 'GHS',
//                 salaryMin: editingJob.salary?.min ? String(editingJob.salary.min) : '',
//                 salaryMax: editingJob.salary?.max ? String(editingJob.salary.max) : '',
//                 salaryPeriod: editingJob.salary?.period || 'monthly',
//                 phoneNumber: editingJob.phoneNumber || '',
//                 emailForApplications: editingJob.emailForApplications || '',
//                 region: editingJob.region || '',
//                 district: editingJob.district || '',
//                 location: editingJob.location || '',
//                 requirements: editingJob.requirements ? editingJob.requirements.join('\n') : '',
//                 responsibilities: editingJob.responsibilities
//                     ? editingJob.responsibilities.join('\n')
//                     : '',
//                 benefits: editingJob.benefits ? editingJob.benefits.join('\n') : '',
//                 applicationDeadline: editingJob.applicationDeadline || '',
//             });

//             setImages(editingJob.jobImage ? [{ uri: editingJob.jobImage, isRemote: true }] : []);
//         } else {
//             resetForm();
//         }
//     }, [editingJob]);

// //Unconsumed promo credit/cash
//       // Restore paid, unconsumed 'job' promo credit if app closed before submitting
//     useEffect(() => {
//         const credit = unconsumedData?.latestCredit;
//         if (!isEditing && credit && !promo.isPromoPaid) {
//             promo.hydratePromo({
//                 promoTier: credit.promoTier,
//                 promoDays: credit.promoDays,
//                 isPromoPaid: true,
//                 paymentReference: credit.reference,
//             });
//             showNotice(
//                 'Unused Promo Credit Found',
//                 `We restored your paid ${credit.promoDays}-day ${credit.promoTier.toUpperCase()} promo (GHS ${credit.amountGhs}). Complete your job details to publish.`
//             );
//         }
//     }, [unconsumedData?.latestCredit?.reference, isEditing, promo.isPromoPaid]);


//     const resetForm = () => {
//         setFormData({
//             companyName: '',
//             title: '',
//             description: '',
//             category: '',
//             jobType: '',
//             workMode: 'On-site',
//             currency: 'GHS',
//             salaryMin: '',
//             salaryMax: '',
//             salaryPeriod: 'monthly',
//             phoneNumber: '',
//             emailForApplications: '',
//             region: '',
//             district: '',
//             location: '',
//             requirements: '',
//             responsibilities: '',
//             benefits: '',
//             applicationDeadline: '',
//         });
//         setImages([]);
//         promo.clearPromo();
//         setShowDistrictModal(false);
//     };

//     const handleCloseModal = () => {
//         setShowModal(false);
//         setEditingJob(null);
//         resetForm();

//         if (router.canGoBack()) {
//             router.back();
//         } else {
//             router.replace('/my-jobs' as any);
//         }
//     };

//     const handleInputChange = (field: string, value: string) => {
//         setFormData((prev) => {
//             const updated = { ...prev, [field]: value };
//             if (field === 'region') {
//                 updated.district = '';
//             }
//             return updated;
//         });
//     };

//     const handlePaystackPromo = () => {
//         if (!promo.selectedPromo || promo.totalPromoCost <= 0) return;

//         payForPromo(
//             {
//                 email: user?.email || '',
//                 amountGhs: promo.totalPromoCost,
//                 listingType: 'job',
//                 ...(editingJob?._id && { excludeListingId: editingJob._id }),
//                 promoTier: promo.selectedPromo.id,
//                 promoDays: promo.promoDays,
//             },
//             (reference) => {
//                 promo.markPromoPaid(reference);
//             }
//         );
//     };

//     const handleSubmit = async () => {
//         if (
//             !formData.companyName.trim() ||
//             !formData.title.trim() ||
//             !formData.description.trim() ||
//             !formData.category ||
//             !formData.jobType ||
//             !formData.region ||
//             !formData.district ||
//             !formData.location.trim()
//         ) {
//             showNotice('Missing Information', 'Please fill out all mandatory fields.');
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

//         const parseNumericInput = (val: string | number | undefined) => {
//             const cleaned = String(val ?? '').replace(/,/g, '').trim();
//             return cleaned ? Number(cleaned) : 0;
//         };

//         const cleanSalaryMin = parseNumericInput(formData.salaryMin);
//         const cleanSalaryMax = parseNumericInput(formData.salaryMax);

//         const finalPayload = {
//             companyName: formData.companyName,
//             title: formData.title,
//             description: formData.description,
//             category: formData.category,
//             jobType: formData.jobType,
//             workMode: formData.workMode,
//             salary: {
//                 currency: formData.currency,
//                 min: cleanSalaryMin,
//                 max: cleanSalaryMax,
//                 period: formData.salaryPeriod,
//             },
//             phoneNumber: formData.phoneNumber || undefined,
//             emailForApplications: formData.emailForApplications || undefined,
//             region: formData.region,
//             district: formData.district,
//             location: formData.location,
//             requirements: formData.requirements
//                 ? formData.requirements.split('\n').filter((r) => r.trim() !== '')
//                 : [],
//             responsibilities: formData.responsibilities
//                 ? formData.responsibilities.split('\n').filter((r) => r.trim() !== '')
//                 : [],
//             benefits: formData.benefits
//                 ? formData.benefits.split('\n').filter((b) => b.trim() !== '')
//                 : [],
//             applicationDeadline: formData.applicationDeadline || undefined,
//             ...promoPayload,
//         };

//         try {
//             if (isEditing) {
//                 const remoteImage = images.find((img) => img.isRemote);
//                 const localPick = images.find((img) => !img.isRemote);
//                 const selectedImage = localPick || remoteImage;

//                 await updateJobAsync({
//                     _id: editingJob._id,
//                     ...finalPayload,
//                     salaryMin: cleanSalaryMin,
//                     salaryMax: cleanSalaryMax,
//                     currency: formData.currency,
//                     salaryPeriod: formData.salaryPeriod,
//                     jobImage: selectedImage
//                         ? {
//                             uri: selectedImage.uri,
//                             isRemote: !!selectedImage.isRemote,
//                             type: selectedImage.type,
//                             name: selectedImage.name,
//                             file: selectedImage.file,
//                         }
//                         : undefined,
//                 });
//                 showNotice('Success', 'Job vacancy updated successfully!');
//             } else {
//                 const localPick = images.find((img) => !img.isRemote);
//                 if (!localPick) {
//                     showNotice('Missing Banner', 'Please upload a job banner image.');
//                     return;
//                 }

//                 await createJobAsync({
//                     ...finalPayload,
//                     jobImage: {
//                         uri: localPick.uri,
//                         type: localPick.type,
//                         name: localPick.name,
//                         file: localPick.file,
//                     },
//                 });
//                 showNotice('Success', 'Job vacancy created successfully!');
//             }

//             handleCloseModal();
//         } catch (error: any) {
//             const errMsg =
//                 error?.response?.data?.message ||
//                 error?.message ||
//                 'Something went wrong while saving your job.';
//             showNotice('Error', errMsg);
//         }
//     };

//     const isSubmitting = isCreatingJob || isUpdatingJob;
//     const districtOptions = formData.region
//         ? GHANA_DISTRICTS_BY_REGION[formData.region as keyof typeof GHANA_DISTRICTS_BY_REGION] || []
//         : [];

//     const daysInMonth = new Date(
//         currentCalendarDate.getFullYear(),
//         currentCalendarDate.getMonth() + 1,
//         0
//     ).getDate();
//     const firstDayOfMonth = new Date(
//         currentCalendarDate.getFullYear(),
//         currentCalendarDate.getMonth(),
//         1
//     ).getDay();

//     const handleSelectCalendarDate = (day: number) => {
//         const selected = new Date(
//             currentCalendarDate.getFullYear(),
//             currentCalendarDate.getMonth(),
//             day
//         );
//         const formatted = selected.toISOString().split('T')[0];
//         handleInputChange('applicationDeadline', formatted);
//         setShowCalendarModal(false);
//     };

//     if (!showModal) return null;

//     return (
//         <KeyboardAvoidingView
//             behavior={Platform.OS === 'ios' ? 'padding' : undefined}
//             className="flex-1 bg-white"
//         >
//             <View className="flex-1">
//                 <CreateJobFormFields
//                     formData={formData}
//                     handleInputChange={handleInputChange}
//                     images={images}
//                     pickImages={pickImages}
//                     takePhoto={takePhoto}
//                     removeImage={removeImage}
//                     handleSubmit={handleSubmit}
//                     handleClose={handleCloseModal}
//                     isSubmitting={isSubmitting}
//                     setShowRegionModal={setShowRegionModal}
//                     setShowDistrictModal={setShowDistrictModal}
//                     setShowCategoryModal={setShowCategoryModal}
//                     setShowWorkModeModal={setShowWorkModeModal}
//                     setShowJobTypeModal={setShowJobTypeModal}
//                     setShowCalendarModal={setShowCalendarModal}
//                     promoSection={
//                         <ListingPromoSelector
//                             listingType="job"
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

//             {/* Region Picker */}
//             <FlatListPickerModal
//                 visible={showRegionModal}
//                 title="Select Region"
//                 data={GHANA_REGIONS}
//                 selectedValue={formData.region}
//                 onSelect={(val: string) => {
//                     handleInputChange('region', val);
//                     setShowRegionModal(false);
//                 }}
//                 onClose={() => setShowRegionModal(false)}
//             />

//             {/* District Picker */}
//             <FlatListPickerModal
//                 visible={showDistrictModal}
//                 title="Select District"
//                 data={districtOptions}
//                 selectedValue={formData.district}
//                 onSelect={(val: string) => {
//                     handleInputChange('district', val);
//                     setShowDistrictModal(false);
//                 }}
//                 onClose={() => setShowDistrictModal(false)}
//             />

//             {/* Category Picker */}
//             <FlatListPickerModal
//                 visible={showCategoryModal}
//                 title="Select Job Category"
//                 data={JOB_CATEGORIES}
//                 selectedValue={formData.category}
//                 onSelect={(val: string) => {
//                     handleInputChange('category', val);
//                     setShowCategoryModal(false);
//                 }}
//                 onClose={() => setShowCategoryModal(false)}
//             />

//             {/* Work Mode Picker */}
//             <FlatListPickerModal
//                 visible={showWorkModeModal}
//                 title="Select Work Mode"
//                 data={workModeOptions}
//                 selectedValue={formData.workMode}
//                 onSelect={(val: string) => {
//                     handleInputChange('workMode', val);
//                     setShowWorkModeModal(false);
//                 }}
//                 onClose={() => setShowWorkModeModal(false)}
//             />

//             {/* Job Type Picker */}
//             <FlatListPickerModal
//                 visible={showJobTypeModal}
//                 title="Select Job Type"
//                 data={jobTypeOptions}
//                 selectedValue={formData.jobType}
//                 onSelect={(val: string) => {
//                     handleInputChange('jobType', val);
//                     setShowJobTypeModal(false);
//                 }}
//                 onClose={() => setShowJobTypeModal(false)}
//             />

//             {/* Paystack In-App Checkout Modal */}
//             <PaystackCheckoutModal
//                 checkoutUrl={checkoutUrl}
//                 onSuccessRedirect={verifyAndComplete}
//                 onClose={closeCheckout}
//             />

//             {/* Application Deadline Calendar Modal */}
//             {showCalendarModal && (
//                 <Modal
//                     visible={showCalendarModal}
//                     transparent
//                     animationType="fade"
//                     onRequestClose={() => setShowCalendarModal(false)}
//                 >
//                     <View className="flex-1 justify-center items-center bg-black/50 px-5">
//                         <View className="bg-white rounded-3xl w-full p-5 shadow-xl">
//                             <View className="flex-row justify-between items-center mb-4">
//                                 <TouchableOpacity
//                                     onPress={() =>
//                                         setCurrentCalendarDate(
//                                             new Date(
//                                                 currentCalendarDate.getFullYear(),
//                                                 currentCalendarDate.getMonth() - 1,
//                                                 1
//                                             )
//                                         )
//                                     }
//                                     className="p-2 bg-gray-100 rounded-full"
//                                 >
//                                     <Ionicons name="chevron-back" size={18} color="#374151" />
//                                 </TouchableOpacity>

//                                 <Text className="text-base font-bold text-gray-900">
//                                     {currentCalendarDate.toLocaleDateString('en-US', {
//                                         month: 'long',
//                                         year: 'numeric',
//                                     })}
//                                 </Text>

//                                 <TouchableOpacity
//                                     onPress={() =>
//                                         setCurrentCalendarDate(
//                                             new Date(
//                                                 currentCalendarDate.getFullYear(),
//                                                 currentCalendarDate.getMonth() + 1,
//                                                 1
//                                             )
//                                         )
//                                     }
//                                     className="p-2 bg-gray-100 rounded-full"
//                                 >
//                                     <Ionicons name="chevron-forward" size={18} color="#374151" />
//                                 </TouchableOpacity>
//                             </View>

//                             <View className="flex-row flex-wrap">
//                                 {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
//                                     <View key={`empty-${idx}`} className="w-[14.28%] h-10" />
//                                 ))}
//                                 {Array.from({ length: daysInMonth }).map((_, idx) => {
//                                     const day = idx + 1;
//                                     return (
//                                         <TouchableOpacity
//                                             key={day}
//                                             onPress={() => handleSelectCalendarDate(day)}
//                                             className="w-[14.28%] h-10 items-center justify-center rounded-full active:bg-blue-100"
//                                         >
//                                             <Text className="text-gray-800 font-medium text-sm">
//                                                 {day}
//                                             </Text>
//                                         </TouchableOpacity>
//                                     );
//                                 })}
//                             </View>

//                             <TouchableOpacity
//                                 onPress={() => setShowCalendarModal(false)}
//                                 className="mt-4 py-2.5 bg-gray-100 rounded-xl items-center"
//                             >
//                                 <Text className="text-gray-700 font-bold text-sm">Cancel</Text>
//                             </TouchableOpacity>
//                         </View>
//                     </View>
//                 </Modal>
//             )}
//         </KeyboardAvoidingView>
//     );
// };

// export default CreateJobForm;




// import {
//     View,
//     Modal,
//     KeyboardAvoidingView,
//     Platform,
//     Alert,
//     Text,
//     TouchableOpacity,
//     Keyboard,
// } from 'react-native';
// import React, { useEffect, useState } from 'react';
// import { useRouter } from 'expo-router';
// import { useUpdateJob } from '../../hooks/useUpdateJob';
// import { useCreateJob } from '../../hooks/useCreateJob';
// import { CreateJobFormFields } from '../createJob/CreateJobFormFields';
// import { Ionicons } from '@expo/vector-icons';
// import FlatListPickerModal from '../FlatListPickerModal';
// import { useAuth } from '../../contexts/authContext';
// import { usePromoSelection } from '../../hooks/usePromoSelection';
// import { usePaystackPromo } from '../../hooks/usePaystackPromo';
// import { ListingPromoSelector } from '../promo/ListingPromoSelecter';
// import { PaystackCheckoutModal } from '../promo/PaystackCheckoutModal';
// import {
//     GHANA_DISTRICTS_BY_REGION,
//     GHANA_REGIONS,
//     JOB_CATEGORIES,
//     WORK_MODE,
//     JOB_TYPES,
// } from '../../constants/createJobs';

// type WorkModeType = typeof WORK_MODE[number];

// const jobTypeOptions = Array.isArray(JOB_TYPES)
//     ? JOB_TYPES.map((item: any) =>
//         typeof item === 'string' ? item : item?.value || item?.label || String(item)
//     )
//     : [];

// const workModeOptions = Array.isArray(WORK_MODE)
//     ? WORK_MODE.map((item: any) =>
//         typeof item === 'string' ? item : item?.value || item?.label || String(item)
//     )
//     : [];

// interface CreateJobFormProps {
//     showModal: boolean;
//     setShowModal: (show: boolean) => void;
//     editingJob: any | null;
//     setEditingJob: (job: any | null) => void;
//     images: any[];
//     setImages: (images: any[]) => void;
//     pickImages: () => Promise<void>;
//     takePhoto: () => Promise<void>;
//     removeImage: (index: number) => void;
// }

//  export const CreateJobForm = ({
//     showModal,
//     setShowModal,
//     editingJob,
//     setEditingJob,
//     images,
//     setImages,
//     pickImages,
//     takePhoto,
//     removeImage,
// }: CreateJobFormProps) => {
//     const isEditing = !!editingJob;
//     const router = useRouter();
//     const { user } = useAuth();

//     const { createJobAsync, isCreatingJob } = useCreateJob();
//     const { updateJobAsync, isUpdatingJob } = useUpdateJob();

//     const promo = usePromoSelection('job');
//     const { payForPromo, isProcessing, checkoutUrl, verifyAndComplete, closeCheckout } =
//         usePaystackPromo((reference) => {
//             promo.markPromoPaid(reference);
//         });


//     const [showRegionModal, setShowRegionModal] = useState(false);
//     const [showDistrictModal, setShowDistrictModal] = useState(false);
//     const [showCategoryModal, setShowCategoryModal] = useState(false);
//     const [showWorkModeModal, setShowWorkModeModal] = useState(false);
//     const [showJobTypeModal, setShowJobTypeModal] = useState(false);
//     const [showCalendarModal, setShowCalendarModal] = useState(false);
//     const [currentCalendarDate, setCurrentCalendarDate] = useState(new Date());

//     const [formData, setFormData] = useState({
//         companyName: '',
//         title: '',
//         description: '',
//         category: '',
//         jobType: '',
//         workMode: 'On-site' as WorkModeType,
//         currency: 'GHS',
//         salaryMin: '',
//         salaryMax: '',
//         salaryPeriod: 'monthly',
//         phoneNumber: '',
//         emailForApplications: '',
//         region: '',
//         district: '',
//         location: '',
//         requirements: '',
//         responsibilities: '',
//         benefits: '',
//         applicationDeadline: '',
//     });

//     const showNotice = (title: string, message: string) => {
//         if (Platform.OS === 'web') {
//             window.alert(`${title}\n\n${message}`);
//         } else {
//             Alert.alert(title, message);
//         }
//     };

//     useEffect(() => {
//         if (editingJob) {
//             promo.hydratePromo({
//                 promoTier: editingJob.promoTier || 'none',
//                 promoDays: editingJob.promoDays || 7,
//                 isPromoPaid: Boolean(
//                     editingJob.isPromoPaid ||
//                     (editingJob.promoTier && editingJob.promoTier !== 'none')
//                 ),
//                 paymentReference: editingJob.promoPaymentReference || null,
//             });

//             setFormData({
//                 companyName: editingJob.companyName || '',
//                 title: editingJob.title || '',
//                 description: editingJob.description || '',
//                 category: editingJob.category || '',
//                 jobType: editingJob.jobType || '',
//                 workMode: editingJob.workMode || 'On-site',
//                 currency: editingJob.salary?.currency || 'GHS',
//                 salaryMin: editingJob.salary?.min ? String(editingJob.salary.min) : '',
//                 salaryMax: editingJob.salary?.max ? String(editingJob.salary.max) : '',
//                 salaryPeriod: editingJob.salary?.period || 'monthly',
//                 phoneNumber: editingJob.phoneNumber || '',
//                 emailForApplications: editingJob.emailForApplications || '',
//                 region: editingJob.region || '',
//                 district: editingJob.district || '',
//                 location: editingJob.location || '',
//                 requirements: editingJob.requirements ? editingJob.requirements.join('\n') : '',
//                 responsibilities: editingJob.responsibilities ? editingJob.responsibilities.join('\n') : '',
//                 benefits: editingJob.benefits ? editingJob.benefits.join('\n') : '',
//                 applicationDeadline: editingJob.applicationDeadline || '',
//             });

//             setImages(editingJob.jobImage ? [{ uri: editingJob.jobImage, isRemote: true }] : []);
//         } else {
//             resetForm();
//         }
//     }, [editingJob]);

//     const resetForm = () => {
//         setFormData({
//             companyName: '',
//             title: '',
//             description: '',
//             category: '',
//             jobType: '',
//             workMode: 'On-site',
//             currency: 'GHS',
//             salaryMin: '',
//             salaryMax: '',
//             salaryPeriod: 'monthly',
//             phoneNumber: '',
//             emailForApplications: '',
//             region: '',
//             district: '',
//             location: '',
//             requirements: '',
//             responsibilities: '',
//             benefits: '',
//             applicationDeadline: '',
//         });
//         setImages([]);
//         promo.clearPromo();
//         setShowDistrictModal(false);
//     };

//     const handleCloseModal = () => {
//         setShowModal(false);
//         setEditingJob(null);
//         resetForm();

//         if (router.canGoBack()) {
//             router.back();
//         } else {
//             router.replace('/my-jobs' as any);
//         }
//     };

//     const handleInputChange = (field: string, value: string) => {
//         setFormData((prev) => {
//             const updated = { ...prev, [field]: value };
//             if (field === 'region') {
//                 updated.district = '';
//             }
//             return updated;
//         });
//     };

//     const handlePaystackPromo = () => {
//         if (!promo.selectedPromo || promo.totalPromoCost <= 0) return;

//         payForPromo(
//             {
//                 email: user?.email || '',
//                 amountGhs: promo.totalPromoCost,
//                 listingType: 'job',
//                 promoTier: promo.selectedPromo.id,
//                 promoDays: promo.promoDays,
//             },
//             (reference) => {
//                 promo.markPromoPaid(reference);
//             }
//         );
//     };




//     const handleSubmit = async () => {
//         if (
//             !formData.companyName.trim() ||
//             !formData.title.trim() ||
//             !formData.description.trim() ||
//             !formData.category ||
//             !formData.jobType ||
//             !formData.region ||
//             !formData.district ||
//             !formData.location.trim()
//         ) {
//             showNotice('Missing Information', 'Please fill out all mandatory fields.');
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

//         const parseNumericInput = (val: string | number | undefined) => {
//             const cleaned = String(val ?? '').replace(/,/g, '').trim();
//             return cleaned ? Number(cleaned) : 0;
//         };

//         const cleanSalaryMin = parseNumericInput(formData.salaryMin);
//         const cleanSalaryMax = parseNumericInput(formData.salaryMax);

//         const finalPayload = {
//             companyName: formData.companyName,
//             title: formData.title,
//             description: formData.description,
//             category: formData.category,
//             jobType: formData.jobType,
//             workMode: formData.workMode,
//             salary: {
//                 currency: formData.currency,
//                 min: cleanSalaryMin,
//                 max: cleanSalaryMax,
//                 period: formData.salaryPeriod,
//             },
//             phoneNumber: formData.phoneNumber || undefined,
//             emailForApplications: formData.emailForApplications || undefined,
//             region: formData.region,
//             district: formData.district,
//             location: formData.location,
//             requirements: formData.requirements
//                 ? formData.requirements.split('\n').filter((r) => r.trim() !== '')
//                 : [],
//             responsibilities: formData.responsibilities
//                 ? formData.responsibilities.split('\n').filter((r) => r.trim() !== '')
//                 : [],
//             benefits: formData.benefits
//                 ? formData.benefits.split('\n').filter((b) => b.trim() !== '')
//                 : [],
//             applicationDeadline: formData.applicationDeadline || undefined,
//             ...promoPayload,
//         };

//         try {
//             if (isEditing) {
//                 const remoteImage = images.find((img) => img.isRemote);
//                 const localPick = images.find((img) => !img.isRemote);
//                 const selectedImage = localPick || remoteImage;

//                 await updateJobAsync({
//                     _id: editingJob._id,
//                     ...finalPayload,
//                     salaryMin: cleanSalaryMin,
//                     salaryMax: cleanSalaryMax,
//                     currency: formData.currency,
//                     salaryPeriod: formData.salaryPeriod,
//                     jobImage: selectedImage
//                         ? {
//                             uri: selectedImage.uri,
//                             isRemote: !!selectedImage.isRemote,
//                             type: selectedImage.type,
//                             name: selectedImage.name,
//                             file: selectedImage.file, // Preserves browser File for web uploads
//                         }
//                         : undefined,
//                 });
//                 showNotice('Success', 'Job vacancy updated successfully!');
//             } else {
//                 const localPick = images.find((img) => !img.isRemote);
//                 if (!localPick) {
//                     showNotice('Missing Banner', 'Please upload a job banner image.');
//                     return;
//                 }

//                 await createJobAsync({
//                     ...finalPayload,
//                     jobImage: {
//                         uri: localPick.uri,
//                         type: localPick.type,
//                         name: localPick.name,
//                         file: localPick.file,
//                     },
//                 });
//                 showNotice('Success', 'Job vacancy created successfully!');
//             }

//             handleCloseModal();
//         } catch (error: any) {
//             const errMsg =
//                 error?.response?.data?.message ||
//                 error?.message ||
//                 'Something went wrong while saving your job.';
//             showNotice('Error', errMsg);
//         }
//     }
//         const isSubmitting = isCreatingJob || isUpdatingJob;
//         const districtOptions = formData.region
//             ? GHANA_DISTRICTS_BY_REGION[formData.region as keyof typeof GHANA_DISTRICTS_BY_REGION] || []
//             : [];




//         const daysInMonth = new Date(
//             currentCalendarDate.getFullYear(),
//             currentCalendarDate.getMonth() + 1,
//             0
//         ).getDate();
//         const firstDayOfMonth = new Date(
//             currentCalendarDate.getFullYear(),
//             currentCalendarDate.getMonth(),
//             1
//         ).getDay();

//         const handleSelectCalendarDate = (day: number) => {
//             const selected = new Date(
//                 currentCalendarDate.getFullYear(),
//                 currentCalendarDate.getMonth(),
//                 day
//             );
//             const formatted = selected.toISOString().split('T')[0];
//             handleInputChange('applicationDeadline', formatted);
//             setShowCalendarModal(false);
//         };


//         if (!showModal) return null;

//         return (
//             <KeyboardAvoidingView
//                 behavior={Platform.OS === 'ios' ? 'padding' : undefined}
//                 className="flex-1 bg-white"
//             >
//                 <View className="flex-1">
//                     <CreateJobFormFields
//                         formData={formData}
//                         handleInputChange={handleInputChange}
//                         images={images}
//                         pickImages={pickImages}
//                         takePhoto={takePhoto}
//                         removeImage={removeImage}
//                         handleSubmit={handleSubmit}
//                         handleClose={handleCloseModal}
//                         isSubmitting={isSubmitting}
//                         setShowRegionModal={setShowRegionModal}
//                         setShowDistrictModal={setShowDistrictModal}
//                         setShowCategoryModal={setShowCategoryModal}
//                         setShowWorkModeModal={setShowWorkModeModal}
//                         setShowJobTypeModal={setShowJobTypeModal}
//                         setShowCalendarModal={setShowCalendarModal}
//                         promoSection={
//                             <ListingPromoSelector
//                                 listingType="job"
//                                 promoTier={promo.promoTier}
//                                 promoDays={promo.promoDays}
//                                 isPromoPaid={promo.isPromoPaid}
//                                 isProcessingPayment={isProcessing}
//                                 onSelectTier={promo.selectTier}
//                                 onClearPromo={promo.clearPromo}
//                                 onSelectDays={promo.selectDays}
//                                 onPayPress={handlePaystackPromo}
//                             />
//                         }
//                         isPromoBlocked={promo.isPostBlockedByPromo}
//                         promoBlockedAmount={promo.totalPromoCost}
//                     />

//                 </View>

//                 {/* Region Picker */}
//                 <FlatListPickerModal
//                     visible={showRegionModal}
//                     title="Select Region"
//                     data={GHANA_REGIONS}
//                     selectedValue={formData.region}
//                     onSelect={(val: string) => {
//                         handleInputChange('region', val);
//                         setShowRegionModal(false);
//                     }}
//                     onClose={() => setShowRegionModal(false)}
//                 />

//                 {/* District Picker */}
//                 <FlatListPickerModal
//                     visible={showDistrictModal}
//                     title="Select District"
//                     data={districtOptions}
//                     selectedValue={formData.district}
//                     onSelect={(val: string) => {
//                         handleInputChange('district', val);
//                         setShowDistrictModal(false);
//                     }}
//                     onClose={() => setShowDistrictModal(false)}
//                 />

//                 {/* Category Picker */}
//                 <FlatListPickerModal
//                     visible={showCategoryModal}
//                     title="Select Job Category"
//                     data={JOB_CATEGORIES}
//                     selectedValue={formData.category}
//                     onSelect={(val: string) => {
//                         handleInputChange('category', val);
//                         setShowCategoryModal(false);
//                     }}
//                     onClose={() => setShowCategoryModal(false)}
//                 />

//                 {/* Work Mode Picker */}
//                 <FlatListPickerModal
//                     visible={showWorkModeModal}
//                     title="Select Work Mode"
//                     data={workModeOptions}
//                     selectedValue={formData.workMode}
//                     onSelect={(val: string) => {
//                         handleInputChange('workMode', val);
//                         setShowWorkModeModal(false);
//                     }}
//                     onClose={() => setShowWorkModeModal(false)}
//                 />

//                 {/* Job Type Picker */}
//                 <FlatListPickerModal
//                     visible={showJobTypeModal}
//                     title="Select Job Type"
//                     data={jobTypeOptions}
//                     selectedValue={formData.jobType}
//                     onSelect={(val: string) => {
//                         handleInputChange('jobType', val);
//                         setShowJobTypeModal(false);
//                     }}
//                     onClose={() => setShowJobTypeModal(false)}
//                 />

//                 {/* Paystack In-App Checkout Modal */}
//                 <PaystackCheckoutModal
//                     checkoutUrl={checkoutUrl}
//                     onSuccessRedirect={verifyAndComplete}
//                     onClose={closeCheckout}
//                 />

//                 {/* Application Deadline Calendar Modal */}
//                 {showCalendarModal && (
//                     <Modal
//                         visible={showCalendarModal}
//                         transparent
//                         animationType="fade"
//                         onRequestClose={() => setShowCalendarModal(false)}
//                     >
//                         <View className="flex-1 justify-center items-center bg-black/50 px-5">
//                             <View className="bg-white rounded-3xl w-full p-5 shadow-xl">
//                                 <View className="flex-row justify-between items-center mb-4">
//                                     <TouchableOpacity
//                                         onPress={() =>
//                                             setCurrentCalendarDate(
//                                                 new Date(
//                                                     currentCalendarDate.getFullYear(),
//                                                     currentCalendarDate.getMonth() - 1,
//                                                     1
//                                                 )
//                                             )
//                                         }
//                                         className="p-2 bg-gray-100 rounded-full"
//                                     >
//                                         <Ionicons name="chevron-back" size={18} color="#374151" />
//                                     </TouchableOpacity>

//                                     <Text className="text-base font-bold text-gray-900">
//                                         {currentCalendarDate.toLocaleDateString('en-US', {
//                                             month: 'long',
//                                             year: 'numeric',
//                                         })}
//                                     </Text>

//                                     <TouchableOpacity
//                                         onPress={() =>
//                                             setCurrentCalendarDate(
//                                                 new Date(
//                                                     currentCalendarDate.getFullYear(),
//                                                     currentCalendarDate.getMonth() + 1,
//                                                     1
//                                                 )
//                                             )
//                                         }
//                                         className="p-2 bg-gray-100 rounded-full"
//                                     >
//                                         <Ionicons name="chevron-forward" size={18} color="#374151" />
//                                     </TouchableOpacity>
//                                 </View>

//                                 <View className="flex-row flex-wrap">
//                                     {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
//                                         <View key={`empty-${idx}`} className="w-[14.28%] h-10" />
//                                     ))}
//                                     {Array.from({ length: daysInMonth }).map((_, idx) => {
//                                         const day = idx + 1;
//                                         return (
//                                             <TouchableOpacity
//                                                 key={day}
//                                                 onPress={() => handleSelectCalendarDate(day)}
//                                                 className="w-[14.28%] h-10 items-center justify-center rounded-full active:bg-blue-100"
//                                             >
//                                                 <Text className="text-gray-800 font-medium text-sm">
//                                                     {day}
//                                                 </Text>
//                                             </TouchableOpacity>
//                                         );
//                                     })}
//                                 </View>

//                                 <TouchableOpacity
//                                     onPress={() => setShowCalendarModal(false)}
//                                     className="mt-4 py-2.5 bg-gray-100 rounded-xl items-center"
//                                 >
//                                     <Text className="text-gray-700 font-bold text-sm">Cancel</Text>
//                                 </TouchableOpacity>
//                             </View>
//                         </View>
//                     </Modal>
//                 )}
//             </KeyboardAvoidingView>
//         );
//     };
//  export default CreateJobForm;



