import {
    View,
    KeyboardAvoidingView,
    Platform,
    Alert,
    Text,
    TouchableOpacity,
    ActivityIndicator,
    ScrollView,
    Keyboard,
} from 'react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useUpsertJobSeekerProfile } from '../../hooks/useUpsertJobSeekerProfile';
import { SeekJobFormFields } from './SeekJobFormFields';
import { validateSeekJobForm } from './ValidateSeekJobForm';
import { FormValidationBanner } from '../product/FormValidationBanner';
import { Ionicons } from '@expo/vector-icons';
import { FlatListPickerModal } from '../FlatListPickerModal';
import { useAuth } from '../../contexts/authContext';
import { usePromoSelection } from '../../hooks/usePromoSelection';
import { usePaystackPromo, usePromoQuota, useUnconsumedPromo } from '../../hooks/usePaystackPromo';
import { ListingPromoSelector } from '../promo/ListingPromoSelecter';
import {
    GHANA_DISTRICTS_BY_REGION,
    GHANA_REGIONS,
    JOB_CATEGORIES,
    SUB_CATEGORIES_BY_CATEGORY,
    WORK_MODE,
} from '../../constants/seekJob';
import { AddEducationModal, EducationItem } from './AddEducationModal';
import { PaystackCheckoutModal } from '../promo/PaystackCheckoutModal';

type WorkModeType = typeof WORK_MODE[number];

interface FileAttachmentMeta {
    uri: string;
    type: string;
    name: string;
    isRemote: boolean;
    file?: File | Blob;
}

interface SeekJobFormProps {
    showModal: boolean;
    setShowModal: (show: boolean) => void;
    editingJob: any | null;
    setEditingJob: (job: any | null) => void;
    images: any[];
    setImages: (images: any[]) => void;
    pickImages: () => Promise<void>;
    takePhoto: () => Promise<void>;
    removeImage: (index: number) => void;
    resumeFile: FileAttachmentMeta | null;
    pickResume: () => Promise<void>;
    removeResume: () => void;
}

const SeekJobForm = ({
    showModal,
    setShowModal,
    editingJob,
    setEditingJob,
    images,
    setImages,
    pickImages,
    takePhoto,
    removeImage,
    resumeFile,
    pickResume,
    removeResume,
}: SeekJobFormProps) => {
    const isEditing = Boolean(editingJob);
    const router = useRouter();
    const { user } = useAuth();
    const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
    const { mutateAsync, isPending } = useUpsertJobSeekerProfile();

    const { data: promoQuota } = usePromoQuota({
        listingType: 'seekJob',
        excludeListingId: editingJob?._id || '',
        enabled: showModal,
    });

    const canPostWithoutPaying = useMemo(
        () => !promoQuota?.none?.isLimitReached,
        [promoQuota?.none?.isLimitReached]
    );

    const promo = usePromoSelection('seekJob', canPostWithoutPaying);
    const { payForPromo, isProcessing, checkoutUrl, verifyAndComplete, closeCheckout } =
        usePaystackPromo((reference) => {
            promo.markPromoPaid(reference);
        });

    const { data: unconsumedData } = useUnconsumedPromo(
        'seekJob',
        showModal && !promo.isPromoPaid
    );

    const [educationList, setEducationList] = useState<EducationItem[]>([]);
    const [showAddEducationModal, setShowAddEducationModal] = useState(false);
    const [editingEducationIndex, setEditingEducationIndex] = useState<number | null>(null);

    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [showJobTypeModal, setShowJobTypeModal] = useState(false);
    const [showRegionModal, setShowRegionModal] = useState(false);
    const [showDistrictModal, setShowDistrictModal] = useState(false);
    const [showWorkModeModal, setShowWorkModeModal] = useState(false);

    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [keyboardHeight, setKeyboardHeight] = useState(0);

    const validationErrors = useMemo(
        () => Object.values(fieldErrors).filter(Boolean),
        [fieldErrors]
    );

    const clearValidationErrors = () => setFieldErrors({});

    const [formData, setFormData] = useState({
        professionalHeadline: '',
        bio: '',
        category: '',
        seekJobType: '',
        preferredJobTypes: [] as string[],
        skillsString: '',
        expectedSalaryMin: '',
        expectedSalaryCurrency: 'GHS',
        isSearchingForJob: true,
        region: '',
        district: '',
        location: '',
        phoneNumber: '',
        workMode: 'On-site' as WorkModeType,
    });

    const showNotice = (title: string, message: string) => {
        if (Platform.OS === 'web') {
            window.alert(`${title}\n\n${message}`);
        } else {
            Alert.alert(title, message);
        }
    };

    // Clear image error immediately once a photo is selected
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
        const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
        const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

        const showSub = Keyboard.addListener(showEvent, (e) => {
            setKeyboardHeight(e.endCoordinates.height);
        });
        const hideSub = Keyboard.addListener(hideEvent, () => {
            setKeyboardHeight(0);
        });

        return () => {
            showSub.remove();
            hideSub.remove();
        };
    }, []);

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
                professionalHeadline: editingJob.professionalHeadline || '',
                bio: editingJob.bio || '',
                category: editingJob.category || '',
                seekJobType: editingJob.seekJobType || '',
                preferredJobTypes: Array.isArray(editingJob.preferredJobTypes)
                    ? editingJob.preferredJobTypes
                    : [],
                skillsString: editingJob.skills ? editingJob.skills.join(', ') : '',
                expectedSalaryMin: editingJob.expectedSalary?.min
                    ? String(editingJob.expectedSalary.min)
                    : '',
                expectedSalaryCurrency: editingJob.expectedSalary?.currency || 'GHS',
                isSearchingForJob:
                    editingJob.isSearchingForJob !== undefined ? editingJob.isSearchingForJob : true,
                region: editingJob.region || '',
                district: editingJob.district || '',
                location: editingJob.location || '',
                phoneNumber: editingJob.phoneNumber || '',
                workMode: editingJob.workMode || 'On-site',
            });

            setEducationList(editingJob.education || []);
            setImages(
                editingJob.profilePicture ? [{ uri: editingJob.profilePicture, isRemote: true }] : []
            );
            setFieldErrors({});
        } else {
            resetForm();
        }
    }, [editingJob]);

    // Restore paid, unconsumed 'seekJob' promo credit if app closed before submitting
    useEffect(() => {
        const credit = unconsumedData?.latestCredit;
        if (credit && !promo.isPromoPaid) {
            promo.hydratePromo({
                promoTier: credit.promoTier,
                promoDays: credit.promoDays,
                isPromoPaid: true,
                paymentReference: credit.reference,
            });
            showNotice(
                'Unused Promo Credit Found',
                `We restored your paid ${credit.promoDays}-day ${credit.promoTier.toUpperCase()} promo (GHS ${credit.amountGhs}). Complete your profile details to publish.`
            );
        }
    }, [unconsumedData?.latestCredit?.reference, promo.isPromoPaid]);

    const resetForm = () => {
        setFormData({
            professionalHeadline: '',
            bio: '',
            category: '',
            seekJobType: '',
            preferredJobTypes: [],
            skillsString: '',
            expectedSalaryMin: '',
            expectedSalaryCurrency: 'GHS',
            isSearchingForJob: true,
            region: '',
            district: '',
            location: '',
            phoneNumber: '',
            workMode: 'On-site',
        });
        setImages([]);
        removeResume();
        promo.clearPromo();
        setEducationList([]);
        setEditingEducationIndex(null);
        setShowDistrictModal(false);
        setFieldErrors({});
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setEditingJob(null);
        resetForm();

        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/(tabs)/profile' as any);
        }
    };

    const handleInputChange = (field: string, value: any) => {
        setFormData((prev) => {
            let processedValue = value;
            if (field === 'isSearchingForJob') {
                processedValue = value === true || String(value) === 'true';
            }
            const updated = { ...prev, [field]: processedValue };
            if (field === 'region') {
                updated.district = '';
            }
            if (field === 'category') {
                updated.seekJobType = '';
            }
            return updated;
        });

             setFieldErrors((prev) => {
            if (!prev[field]) return prev;
            const next = { ...prev };
            delete next[field];
            return next;
        });
    };

    const handleSaveEducation = (item: EducationItem) => {
        if (editingEducationIndex !== null) {
            setEducationList((prev) =>
                prev.map((edu, idx) => (idx === editingEducationIndex ? item : edu))
            );
            setEditingEducationIndex(null);
        } else {
            setEducationList((prev) => [...prev, item]);
        }
    };

    const openEditEducation = (index: number) => {
        setEditingEducationIndex(index);
        setShowAddEducationModal(true);
    };

    const openAddEducation = () => {
        setEditingEducationIndex(null);
        setShowAddEducationModal(true);
    };

    const handlePaystackPromo = () => {
        if (!promo.selectedPromo || promo.totalPromoCost <= 0) return;

        payForPromo(
            {
                email: user?.email || '',
                amountGhs: promo.totalPromoCost,
                listingType: 'seekJob',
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
        const errors = validateSeekJobForm(formData, images, false);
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

        const parsedSkillsArray = formData.skillsString
            ? formData.skillsString
                .split(',')
                .map((s) => s.trim())
                .filter((s) => s !== '')
            : [];

        const cleanExpectedSalary =
            Number(String(formData.expectedSalaryMin ?? '').replace(/,/g, '').trim()) || 0;

        const localImageFile = images.find((img) => !img.isRemote);
        const localResumeFile = resumeFile && !resumeFile.isRemote ? resumeFile : undefined;

        const formattedEducation = educationList.map((edu) => ({
            ...edu,
            startDate:
                edu.startDate instanceof Date
                    ? edu.startDate.toISOString()
                    : String(edu.startDate || ''),
            endDate:
                edu.endDate instanceof Date
                    ? edu.endDate.toISOString()
                    : edu.endDate
                        ? String(edu.endDate)
                        : undefined,
        }));

        try {
            await mutateAsync({
                professionalHeadline: formData.professionalHeadline.trim(),
                bio: formData.bio.trim(),
                category: formData.category,
                seekJobType: formData.seekJobType,
                skills: parsedSkillsArray,
                experience: editingJob?.experience || [],
                education: formattedEducation,
                preferredJobTypes: formData.preferredJobTypes,
                expectedSalaryMin: cleanExpectedSalary,
                expectedSalaryCurrency: formData.expectedSalaryCurrency,
                isSearchingForJob: formData.isSearchingForJob,
                region: formData.region,
                district: formData.district,
                location: formData.location,
                phoneNumber: formData.phoneNumber.trim(),
                workMode: formData.workMode,
                profilePictureFile: localImageFile || null,
                resumeFile: localResumeFile || null,
                promoTier: promo.promoTier,
                promoDays: promo.promoTier === 'none' ? 0 : promo.promoDays,
                promoAmount: promo.totalPromoCost,
                promoPaymentReference: promo.paymentReference,
            });

            showNotice('Success', 'Job seeker profile saved successfully!');
            handleCloseModal();
        } catch (error: any) {
            const errMsg =
                error?.response?.data?.message ||
                error?.message ||
                'Something went wrong while saving your profile.';
            showNotice('Error', errMsg);
        }
    };

    const districtOptions = formData.region
        ? GHANA_DISTRICTS_BY_REGION[formData.region as keyof typeof GHANA_DISTRICTS_BY_REGION] || []
        : [];
    const subCategoryOptions = formData.category
        ? SUB_CATEGORIES_BY_CATEGORY[formData.category as keyof typeof SUB_CATEGORIES_BY_CATEGORY] || []
        : [];

    if (!showModal) return null;

       return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            className="flex-1 bg-white"
        >
            <ScrollView
                ref={scrollViewRef}
                className="flex-1 px-5 py-4 bg-white"
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets={true}
                showsVerticalScrollIndicator={Platform.OS === 'web'}
                contentContainerStyle={{
                    paddingBottom: keyboardHeight > 0 ? keyboardHeight + 120 : 120,
                }}
            >
                <View className="w-full max-w-2xl self-center flex-1 pt-2">
                    {/* Header Row */}
                    <View className="flex-row items-center justify-between pb-3 mb-2 border-b border-gray-100">
                        <View>
                            <Text className="text-gray-900 font-extrabold text-xl">
                                {editingJob ? 'Modify Seeker Profile' : 'Job Seeker Profile'}
                            </Text>
                            <Text className="text-gray-400 text-xs mt-0.5 font-medium">
                                Highlight your skills & preferred roles
                            </Text>
                        </View>
                        <TouchableOpacity
                            onPress={handleCloseModal}
                            activeOpacity={0.7}
                            className="bg-gray-100 px-3 py-1.5 rounded-full flex-row items-center"
                        >
                            <Ionicons name="close-outline" size={16} color="#4B5563" />
                            <Text className="text-gray-600 font-semibold text-xs ml-0.5">Cancel</Text>
                        </TouchableOpacity>
                    </View>

                    {validationErrors.length > 0 && (
                        <FormValidationBanner
                            errors={validationErrors}
                            onDismiss={clearValidationErrors}
                        />
                    )}

                    <SeekJobFormFields
                        formData={formData}
                        handleInputChange={handleInputChange}
                        images={images}
                        setFormData={setFormData}
                        pickImages={pickImages}
                        takePhoto={takePhoto}
                        removeImage={removeImage}
                        resumeFile={resumeFile}
                        pickResume={pickResume}
                        removeResume={removeResume}
                        educationList={educationList}
                        setEducationList={setEducationList}
                        openEducationModal={openAddEducation}
                        onEditEducation={openEditEducation}
                        openRegionPicker={() => setShowRegionModal(true)}
                        openDistrictPicker={() => {
                            if (!formData.region) {
                                showNotice('Select Region', 'Please choose a region first.');
                                return;
                            }
                            setShowDistrictModal(true);
                        }}
                        openCategoryPicker={() => setShowCategoryModal(true)}
                        openJobTypePicker={() => {
                            if (!formData.category) {
                                showNotice('Select Category', 'Please choose a job category first.');
                                return;
                            }
                            setShowJobTypeModal(true);
                        }}
                        openWorkModePicker={() => setShowWorkModeModal(true)}
                        fieldErrors={fieldErrors}
                        scrollViewRef={scrollViewRef}
                    />

                    {/* Reusable Promo Tier & Duration Selector */}
                    <ListingPromoSelector
                        listingType="seekJob"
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

                    {/* Submit Button */}
                    <TouchableOpacity
                        onPress={handleSubmit}
                        disabled={isPending || promo.isPostBlockedByPromo}
                        activeOpacity={0.85}
                        className={`mt-4 py-4 rounded-xl items-center justify-center ${
                            isPending || promo.isPostBlockedByPromo ? 'bg-gray-400' : 'bg-gray-900'
                        }`}
                    >
                        {isPending ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <Text className="text-white font-bold text-base">
                                {promo.isPostBlockedByPromo
                                    ? `Pay GHS ${promo.totalPromoCost} Above to Proceed`
                                    : editingJob
                                        ? 'Update Profile'
                                        : 'Publish Profile'}
                            </Text>
                        )}
                    </TouchableOpacity>
                </View>

                {/* Terms and Condition */}
                <View className="mt-3 px-1">
                    <Text className="text-xs text-gray-500 text-center pb-6 leading-relaxed">
                        By clicking on Publish Profile, you accept the{' '}
                        <Text
                            onPress={() => router.push('/terms-and-condition' as any)}
                            className="text-green-600 font-bold underline"
                        >
                            Terms of Use
                        </Text>{' '}
                        and confirm that you will abide by the Safety Tips and declare that this posting does not include any Prohibited Item or image.
                    </Text>
                </View>
            </ScrollView>

            {/* Education Modal */}
            <AddEducationModal
                visible={showAddEducationModal}
                onClose={() => {
                    setShowAddEducationModal(false);
                    setEditingEducationIndex(null);
                }}
                onSave={handleSaveEducation}
                initialData={
                    editingEducationIndex !== null ? educationList[editingEducationIndex] : undefined
                }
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

            {/* Subcategory Picker */}
            <FlatListPickerModal
                visible={showJobTypeModal}
                title="Select Role / Subcategory"
                data={subCategoryOptions}
                selectedValue={formData.seekJobType}
                onSelect={(val: string) => {
                    handleInputChange('seekJobType', val);
                    setShowJobTypeModal(false);
                }}
                onClose={() => setShowJobTypeModal(false)}
            />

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

            {/* Work Mode Picker */}
            <FlatListPickerModal
                visible={showWorkModeModal}
                title="Select Work Mode"
                data={WORK_MODE as unknown as string[]}
                selectedValue={formData.workMode}
                onSelect={(val: string) => {
                    handleInputChange('workMode', val);
                    setShowWorkModeModal(false);
                }}
                onClose={() => setShowWorkModeModal(false)}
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

export default SeekJobForm;



// import {
//     View,
//     KeyboardAvoidingView,
//     Platform,
//     Alert,
//     Text,
//     TouchableOpacity,
//     ActivityIndicator,
//     ScrollView,
//     Keyboard,
// } from 'react-native';
// import React, { useEffect, useState } from 'react';
// import { useRouter } from 'expo-router';
// import { useUpsertJobSeekerProfile } from '../../hooks/useUpsertJobSeekerProfile';
// import { SeekJobFormFields } from './SeekJobFormFields';
// import { Ionicons } from '@expo/vector-icons';
// import { FlatListPickerModal } from '../FlatListPickerModal';
// import {
//     GHANA_DISTRICTS_BY_REGION,
//     GHANA_REGIONS,
//     JOB_CATEGORIES,
//     SUB_CATEGORIES_BY_CATEGORY,
//     WORK_MODE,
// } from '../../constants/seekJob';
// import { AddEducationModal, EducationItem } from './AddEducationModal';

// type WorkModeType = typeof WORK_MODE[number];

// interface FileAttachmentMeta {
//     uri: string;
//     type: string;
//     name: string;
//     isRemote: boolean;
// }

// interface SeekJobFormProps {
//     showModal: boolean;
//     setShowModal: (show: boolean) => void;
//     editingJob: any | null;
//     setEditingJob: (job: any | null) => void;
//     images: any[];
//     setImages: (images: any[]) => void;
//     pickImages: () => Promise<void>;
//     takePhoto: () => Promise<void>;
//     removeImage: (index: number) => void;
//     resumeFile: FileAttachmentMeta | null;
//     pickResume: () => Promise<void>;
//     removeResume: () => void;
// }

// const SeekJobForm = ({
//     showModal,
//     setShowModal,
//     editingJob,
//     setEditingJob,
//     images,
//     setImages,
//     pickImages,
//     takePhoto,
//     removeImage,
//     resumeFile,
//     pickResume,
//     removeResume,
// }: SeekJobFormProps) => {
//     const router = useRouter();
//     const { mutateAsync, isPending } = useUpsertJobSeekerProfile();

//     const [educationList, setEducationList] = useState<EducationItem[]>([]);
//     const [showAddEducationModal, setShowAddEducationModal] = useState(false);
//     const [editingEducationIndex, setEditingEducationIndex] = useState<number | null>(null);

//     const [showCategoryModal, setShowCategoryModal] = useState(false);
//     const [showJobTypeModal, setShowJobTypeModal] = useState(false);
//     const [showRegionModal, setShowRegionModal] = useState(false);
//     const [showDistrictModal, setShowDistrictModal] = useState(false);
//     const [showWorkModeModal, setShowWorkModeModal] = useState(false);

//     const [keyboardHeight, setKeyboardHeight] = useState(0);

//     const [formData, setFormData] = useState({
//         professionalHeadline: '',
//         bio: '',
//         category: '',
//         seekJobType: '',
//         preferredJobTypes: [] as string[],
//         skillsString: '',
//         expectedSalaryMin: '',
//         expectedSalaryCurrency: 'GHS',
//         isSearchingForJob: true,
//         region: '',
//         district: '',
//         location: '',
//         phoneNumber: '',
//         workMode: 'On-site' as WorkModeType,
//     });

//     useEffect(() => {
//         const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
//         const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

//         const showSub = Keyboard.addListener(showEvent, (e) => {
//             setKeyboardHeight(e.endCoordinates.height);
//         });
//         const hideSub = Keyboard.addListener(hideEvent, () => {
//             setKeyboardHeight(0);
//         });

//         return () => {
//             showSub.remove();
//             hideSub.remove();
//         };
//     }, []);

//     useEffect(() => {
//         if (editingJob) {
//             setFormData({
//                 professionalHeadline: editingJob.professionalHeadline || '',
//                 bio: editingJob.bio || '',
//                 category: editingJob.category || '',
//                 seekJobType: editingJob.seekJobType || '',
//                 preferredJobTypes: Array.isArray(editingJob.preferredJobTypes) ? editingJob.preferredJobTypes : [],
//                 skillsString: editingJob.skills ? editingJob.skills.join(', ') : '',
//                 expectedSalaryMin: editingJob.expectedSalary?.min ? String(editingJob.expectedSalary.min) : '',
//                 expectedSalaryCurrency: editingJob.expectedSalary?.currency || 'GHS',
//                 isSearchingForJob: editingJob.isSearchingForJob !== undefined ? editingJob.isSearchingForJob : true,
//                 region: editingJob.region || '',
//                 district: editingJob.district || '',
//                 location: editingJob.location || '',
//                 phoneNumber: editingJob.phoneNumber || '',
//                 workMode: editingJob.workMode || 'On-site',
//             });

//             setEducationList(editingJob.education || []);
//             setImages(editingJob.profilePicture ? [{ uri: editingJob.profilePicture, isRemote: true }] : []);
//         } else {
//             resetForm();
//         }
//     }, [editingJob]);

//     const resetForm = () => {
//         setFormData({
//             professionalHeadline: '',
//             bio: '',
//             category: '',
//             seekJobType: '',
//             preferredJobTypes: [],
//             skillsString: '',
//             expectedSalaryMin: '',
//             expectedSalaryCurrency: 'GHS',
//             isSearchingForJob: true,
//             region: '',
//             district: '',
//             location: '',
//             phoneNumber: '',
//             workMode: 'On-site',
//         });
//         setImages([]);
//         removeResume();
//         setEducationList([]);
//         setEditingEducationIndex(null);
//         setShowDistrictModal(false);
//     };


//     const handleCloseModal = () => {
//         setShowModal(false);
//         setEditingJob(null);
//         resetForm();

//         if (router.canGoBack()) {
//             router.back();
//         } else {
//             router.replace('/(tabs)/profile' as any);
//         }
//     };

//     const handleInputChange = (field: string, value: any) => {
//         setFormData((prev) => {
//             let processedValue = value;
//             if (field === 'isSearchingForJob') {
//                 processedValue = value === true || String(value) === 'true';
//             }
//             const updated = { ...prev, [field]: processedValue };
//             if (field === 'region') {
//                 updated.district = '';
//             }
//             if (field === 'category') {
//                 updated.seekJobType = '';
//             }
//             return updated;
//         });
//     };

//     const handleSaveEducation = (item: EducationItem) => {
//         if (editingEducationIndex !== null) {
//             setEducationList((prev) =>
//                 prev.map((edu, idx) => (idx === editingEducationIndex ? item : edu))
//             );
//             setEditingEducationIndex(null);
//         } else {
//             setEducationList((prev) => [...prev, item]);
//         }
//     };

//     const openEditEducation = (index: number) => {
//         setEditingEducationIndex(index);
//         setShowAddEducationModal(true);
//     };

//     const openAddEducation = () => {
//         setEditingEducationIndex(null);
//         setShowAddEducationModal(true);
//     };

//     const handleSubmit = async () => {
//         if (!formData.professionalHeadline) {
//             Alert.alert('Missing Information', 'Professional headline is required.');
//             return;
//         }

//         if (!formData.category) {
//             Alert.alert('Missing Information', 'Please select a job category.');
//             return;
//         }

//         if (!formData.seekJobType) {
//             Alert.alert('Missing Information', 'Please select a job subcategory.');
//             return;
//         }

//         if (!formData.phoneNumber || !/^0\d{9}$/.test(formData.phoneNumber.trim())) {
//             Alert.alert(
//                 'Invalid Phone Number',
//                 'Please enter a valid 10-digit Ghana phone number (e.g. 0241234567).'
//             );
//             return;
//         }

//         const parsedSkillsArray = formData.skillsString
//             ? formData.skillsString
//                 .split(',')
//                 .map((s) => s.trim())
//                 .filter((s) => s !== '')
//             : [];

//         const localImageFile = images.find((img) => !img.isRemote);
//         const localResumeFile = resumeFile && !resumeFile.isRemote ? resumeFile : undefined;

//         const formattedEducation = educationList.map((edu) => ({
//             ...edu,
//             startDate:
//                 edu.startDate instanceof Date
//                     ? edu.startDate.toISOString()
//                     : String(edu.startDate || ''),
//             endDate: edu.endDate
//                 ? edu.endDate instanceof Date
//                     ? edu.endDate.toISOString()
//                     : String(edu.endDate)
//                 : undefined,
//         }));

//         try {
//             await mutateAsync({
//                 professionalHeadline: formData.professionalHeadline.trim(),
//                 bio: formData.bio.trim(),
//                 category: formData.category,
//                 seekJobType: formData.seekJobType,
//                 skills: parsedSkillsArray,
//                 experience: editingJob?.experience || [],
//                 education: formattedEducation,
//                 preferredJobTypes: formData.preferredJobTypes,
//                 expectedSalaryMin: Number(formData.expectedSalaryMin) || 0,
//                 expectedSalaryCurrency: formData.expectedSalaryCurrency || 'GHS',
//                 isSearchingForJob: formData.isSearchingForJob,
//                 region: formData.region,
//                 district: formData.district,
//                 location: formData.location.trim(),
//                 phoneNumber: formData.phoneNumber.trim(),
//                 workMode: formData.workMode,
//                 profilePictureFile: localImageFile || null,
//                 resumeFile: localResumeFile || null,
//             });

//             handleCloseModal();
//         } catch (error: any) {
//             Alert.alert('Submission Failed', error?.message || 'Unable to save job seeker profile.');
//         }
//     };

//     const availableDistricts = formData.region
//         ? GHANA_DISTRICTS_BY_REGION[formData.region as keyof typeof GHANA_DISTRICTS_BY_REGION] || []
//         : [];

//     const availableSubCategories = formData.category
//         ? SUB_CATEGORIES_BY_CATEGORY[formData.category as keyof typeof SUB_CATEGORIES_BY_CATEGORY] || []
//         : [];

//     return (
//         <KeyboardAvoidingView
//             behavior={Platform.OS === 'ios' ? 'padding' : undefined}
//             className="flex-1 bg-white overflow-hidden"
//             style={Platform.OS === 'web' ? { height: '100vh' as any } : undefined}
//         >
//             {/* Full-width ScrollView so desktop scrollbar sits flush on the right edge */}
//             <ScrollView
//                 className="flex-1 px-5 py-4 bg-white"
//                 showsVerticalScrollIndicator={Platform.OS === 'web'}
//                 keyboardShouldPersistTaps="handled"
//                 automaticallyAdjustKeyboardInsets={true}
//                 contentContainerStyle={{
//                     paddingBottom: keyboardHeight > 0 ? keyboardHeight + 120 : 120,
//                 }}
//             >
//                 <View className="w-full max-w-2xl self-center flex-1 pt-2">
//                     {/* Inline Action Bar Header */}
//                     <View className="flex-row items-center justify-between pb-3 mb-4 border-b border-gray-100">
//                         <View className="flex-1 pr-3">
//                             <Text className="text-gray-900 font-extrabold text-xl">
//                                 {editingJob ? 'Modify Profile' : 'Profile Specifications'}
//                             </Text>
//                             <Text className="text-gray-400 text-xs mt-0.5 font-medium">
//                                 Please provide exact career & skill details
//                             </Text>
//                         </View>
//                         <TouchableOpacity
//                             onPress={handleCloseModal}
//                             activeOpacity={0.7}
//                             className="shrink-0 bg-gray-100 px-3 py-1.5 rounded-full flex-row items-center"
//                         >
//                             <Ionicons name="close-outline" size={16} color="#4B5563" />
//                             <Text className="text-gray-600 font-semibold text-xs ml-0.5">Cancel</Text>
//                         </TouchableOpacity>
//                     </View>

//                     {/* Form Fields */}
//                     <SeekJobFormFields
//                         formData={formData}
//                         setFormData={setFormData}
//                         handleInputChange={handleInputChange}
//                         images={images}
//                         pickImages={pickImages}
//                         takePhoto={takePhoto}
//                         removeImage={removeImage}
//                         resumeFile={resumeFile}
//                         pickResume={pickResume}
//                         removeResume={removeResume}
//                         educationList={educationList}
//                         setEducationList={setEducationList}
//                         openEducationModal={openAddEducation}
//                         onEditEducation={openEditEducation}
//                         openCategoryPicker={() => setShowCategoryModal(true)}
//                         openJobTypePicker={() => {
//                             if (!formData.category) {
//                                 Alert.alert(
//                                     'Select Category First',
//                                     'Please choose a job category before selecting a subcategory.'
//                                 );
//                                 return;
//                             }
//                             setShowJobTypeModal(true);
//                         }}
//                         openRegionPicker={() => setShowRegionModal(true)}
//                         openDistrictPicker={() => {
//                             if (!formData.region) {
//                                 Alert.alert(
//                                     'Select Region First',
//                                     'Please choose your region before selecting a district.'
//                                 );
//                                 return;
//                             }
//                             setShowDistrictModal(true);
//                         }}
//                         openWorkModePicker={() => setShowWorkModeModal(true)}
//                     />


//                     {/* Reusable Promo Tier & Duration Selector */}
//                     <View className="w-full max-w-2xl self-center">
//                         <ListingPromoSelector
//                             listingType="seekJob"
//                             promoTier={promo.promoTier}
//                             promoDays={promo.promoDays}
//                             isPromoPaid={promo.isPromoPaid}
//                             isProcessingPayment={isProcessing}
//                             onSelectTier={promo.selectTier}
//                             onClearPromo={promo.clearPromo}
//                             onSelectDays={promo.selectDays}
//                             onPayPress={handlePaystackPromo}
//                         />
//                     </View>

//                     {/* Submit Button in SeekJobForm.tsx */}
//                     <TouchableOpacity
//                         onPress={handleSubmit}
//                         disabled={isPending || promo.isPostBlockedByPromo}
//                         activeOpacity={0.85}
//                         className={`w-full max-w-2xl self-center mt-2 py-4 rounded-xl items-center justify-center ${isPending || promo.isPostBlockedByPromo ? 'bg-gray-400' : 'bg-gray-900'
//                             }`}
//                     >
//                         {isPending ? (
//                             <ActivityIndicator color="#FFFFFF" />
//                         ) : (
//                             <Text className="text-white font-bold text-base">
//                                 {promo.isPostBlockedByPromo
//                                     ? `Pay GHS ${promo.totalPromoCost} Above to Proceed`
//                                     : editingJob
//                                         ? 'Update Profile'
//                                         : 'Publish Profile'}
//                             </Text>
//                         )}
//                     </TouchableOpacity>

//                 </View>
//             </ScrollView>

//             {/* Standalone Education Modal */}
//             <AddEducationModal
//                 visible={showAddEducationModal}
//                 onClose={() => {
//                     setShowAddEducationModal(false);
//                     setEditingEducationIndex(null);
//                 }}
//                 onSave={handleSaveEducation}
//                 initialData={
//                     editingEducationIndex !== null ? educationList[editingEducationIndex] : null
//                 }
//             />

//             {/* Other Selection Modals */}
//             {showCategoryModal && (
//                 <FlatListPickerModal
//                     visible={showCategoryModal}
//                     title="Select Job Category"
//                     data={JOB_CATEGORIES}
//                     selectedValue={formData.category}
//                     onSelect={(val) => handleInputChange('category', val)}
//                     onClose={() => setShowCategoryModal(false)}
//                 />
//             )}

//             {showJobTypeModal && (
//                 <FlatListPickerModal
//                     visible={showJobTypeModal}
//                     title="Select Subcategory / Role"
//                     data={availableSubCategories}
//                     selectedValue={formData.seekJobType}
//                     onSelect={(val) => handleInputChange('seekJobType', val)}
//                     onClose={() => setShowJobTypeModal(false)}
//                 />
//             )}

//             {showRegionModal && (
//                 <FlatListPickerModal
//                     visible={showRegionModal}
//                     title="Select Region"
//                     data={GHANA_REGIONS}
//                     selectedValue={formData.region}
//                     onSelect={(val) => handleInputChange('region', val)}
//                     onClose={() => setShowRegionModal(false)}
//                 />
//             )}

//             {showDistrictModal && (
//                 <FlatListPickerModal
//                     visible={showDistrictModal}
//                     title="Select District"
//                     data={availableDistricts}
//                     selectedValue={formData.district}
//                     onSelect={(val) => handleInputChange('district', val)}
//                     onClose={() => setShowDistrictModal(false)}
//                 />
//             )}

//             {showWorkModeModal && (
//                 <FlatListPickerModal
//                     visible={showWorkModeModal}
//                     title="Select Work Mode"
//                     data={WORK_MODE}
//                     selectedValue={formData.workMode}
//                     onSelect={(val) => handleInputChange('workMode', val)}
//                     onClose={() => setShowWorkModeModal(false)}
//                 />
//             )}
//         </KeyboardAvoidingView>
//     );
// };

// export default SeekJobForm;