import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Keyboard,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FormInput } from '../FormInput';
import { FormDropdown } from '../FormDropdown';
import { useRouter } from 'expo-router';
import {
  FormValidationBanner,
  ValidatedField,
} from '../product/FormValidationBanner';
import { JOB_FIELD_ORDER } from './ValidateJobForm';

interface CreateJobFormFieldsProps {
  formData: any;
  handleInputChange: (field: string, value: any) => void;
  images: any[];
  pickImages: () => Promise<void>;
  takePhoto: () => Promise<void>;
  removeImage: (index: number) => void;
  setShowCategoryModal: (show: boolean) => void;
  setShowJobTypeModal: (show: boolean) => void;
  setShowWorkModeModal: (show: boolean) => void;
  setShowRegionModal: (show: boolean) => void;
  setShowDistrictModal: (show: boolean) => void;
  setShowCalendarModal: (show: boolean) => void;
  handleSubmit: () => Promise<void>;
  isSubmitting: boolean;
  handleClose: () => void;

  fieldErrors?: Record<string, string>;
  validationErrors?: string[];
  clearValidationErrors?: () => void;

  promoSection?: React.ReactNode;
  isPromoBlocked?: boolean;
  promoBlockedAmount?: number;
}

export const CreateJobFormFields = ({
  formData,
  handleInputChange,
  images,
  pickImages,
  takePhoto,
  removeImage,
  setShowCategoryModal,
  setShowWorkModeModal,
  setShowRegionModal,
  setShowDistrictModal,
  setShowJobTypeModal,
  setShowCalendarModal,
  handleSubmit,
  isSubmitting,
  handleClose,

  fieldErrors = {},
  validationErrors = [],
  clearValidationErrors,

  promoSection,
  isPromoBlocked = false,
  promoBlockedAmount = 0,
}: CreateJobFormFieldsProps) => {
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const router = useRouter();
  const fieldPositions = useRef<Record<string, number>>({});

  const handleRegisterY = (key: string, y: number) => {
    fieldPositions.current[key] = y;
  };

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

  // Auto-scroll to the first invalid field whenever fieldErrors changes
  useEffect(() => {
    if (!fieldErrors || Object.keys(fieldErrors).length === 0) return;

    const firstInvalidKey =
      JOB_FIELD_ORDER.find((key) => Boolean(fieldErrors[key])) ||
      Object.keys(fieldErrors)[0];

    const targetY = fieldPositions.current[firstInvalidKey];
    if (targetY !== undefined && scrollViewRef.current) {
      scrollViewRef.current.scrollTo({
        y: Math.max(targetY - 24, 0),
        animated: true,
      });
    }
  }, [fieldErrors]);

  const errorInputClass = (key: string) =>
    fieldErrors[key] ? 'border-rose-500 bg-rose-50/20' : '';

  return (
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
        {/* Inline Action Bar Header */}
        <View className="flex-row items-center justify-between pb-3 mb-2 border-b border-gray-100">
          <View>
            <Text className="text-gray-900 font-extrabold text-xl">
              {formData.title ? 'Modify Vacancy' : 'Job Specifications'}
            </Text>
            <Text className="text-gray-400 text-xs mt-0.5 font-medium">
              Please provide exact recruitment criteria
            </Text>
          </View>
          <TouchableOpacity
            onPress={handleClose}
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

        {/* Media Picker Banner Section */}
        <ValidatedField
          fieldKey="images"
          error={fieldErrors.images}
          onRegisterY={handleRegisterY}
        >
          <View className="mb-4">
            <Text className="text-black text-sm font-semibold mb-2">
              Company Banner / Job Image ({images.length}/1)
            </Text>
            <ScrollView horizontal={true} showsHorizontalScrollIndicator={false} className="flex-row">
              {images.length < 1 && (
                <TouchableOpacity
                  onPress={takePhoto}
                  className="w-20 h-20 border border-gray-300 rounded-xl items-center justify-center bg-gray-100 mr-2"
                >
                  <Ionicons name="camera" size={24} color="#4B5563" />
                  <Text className="text-[10px] text-gray-500 mt-0.5 font-semibold">Take Photo</Text>
                </TouchableOpacity>
              )}

              {images.length < 1 && (
                <TouchableOpacity
                  onPress={pickImages}
                  className="w-20 h-20 border border-gray-300 rounded-xl items-center justify-center bg-gray-100 mr-4"
                >
                  <Ionicons name="images" size={24} color="#4B5563" />
                  <Text className="text-[10px] text-gray-500 mt-0.5 font-semibold">Add Gallery</Text>
                </TouchableOpacity>
              )}

              {images.map((img: any, index: number) => (
                <View key={index} className="w-24 h-20 mr-3 relative rounded-xl overflow-hidden bg-gray-100">
                  <Image source={{ uri: img.uri }} className="w-full h-full object-cover" />
                  <TouchableOpacity
                    onPress={() => removeImage(index)}
                    className="absolute top-1 right-1 bg-black/60 rounded-full w-5 h-5 items-center justify-center"
                  >
                    <Ionicons name="close-circle" size={16} color="#FFF" />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
            <Text className="mt-1.5 text-xs leading-4 text-gray-500">
              Supported formats: JPEG, JPG, PNG, and WEBP (max 5 MB).
            </Text>
          </View>
        </ValidatedField>

        {/* Company Information Inputs */}
        <ValidatedField fieldKey="companyName" error={fieldErrors.companyName} onRegisterY={handleRegisterY}>
          <FormInput
            label="Company Name"
            required
            placeholder="e.g. MTN Ghana or Retail Shop"
            value={formData.companyName}
            onChangeText={(text) => handleInputChange('companyName', text)}
            className={errorInputClass('companyName')}
          />
        </ValidatedField>

        <ValidatedField fieldKey="title" error={fieldErrors.title} onRegisterY={handleRegisterY}>
          <FormInput
            label="Job Position Title"
            required
            placeholder="e.g. Junior Front-End Developer"
            value={formData.title}
            onChangeText={(text) => handleInputChange('title', text)}
            className={errorInputClass('title')}
          />
        </ValidatedField>

        <ValidatedField fieldKey="description" error={fieldErrors.description} onRegisterY={handleRegisterY}>
          <View className="gap-1">
            <FormInput
              label="Core Job Description"
              required
              placeholder="Outline day-to-day duties..."
              multiline
              numberOfLines={4}
              maxLength={1500}
              value={formData.description}
              onChangeText={(text) => handleInputChange('description', text)}
              className={errorInputClass('description')}
            />
            <Text className="text-xs text-gray-400 self-end">
              {(formData.description ?? '').length}/1500
            </Text>
          </View>
        </ValidatedField>

        <ValidatedField fieldKey="phoneNumber" error={fieldErrors.phoneNumber} onRegisterY={handleRegisterY}>
          <FormInput
            label="Contact Phone Number"
            placeholder="e.g. 0244000000 (Optional)"
            keyboardType="phone-pad"
            maxLength={10}
            value={formData.phoneNumber}
            onChangeText={(text) => handleInputChange('phoneNumber', text.replace(/[^0-9]/g, ''))}
            className={errorInputClass('phoneNumber')}
          />
        </ValidatedField>

        <ValidatedField
          fieldKey="emailForApplications"
          error={fieldErrors.emailForApplications}
          onRegisterY={handleRegisterY}
        >
          <FormInput
            label="Application Email Address"
            placeholder="e.g. careers@company.com (Optional)"
            keyboardType="email-address"
            autoCapitalize="none"
            value={formData.emailForApplications}
            onChangeText={(text) => handleInputChange('emailForApplications', text)}
            className={errorInputClass('emailForApplications')}
          />
        </ValidatedField>

              {/* Dropdowns */}
        <ValidatedField
          fieldKey="category"
          error={fieldErrors.category}
          onRegisterY={handleRegisterY}
        >
          <FormDropdown
            label="Job Category / Industry"
            required
            placeholder="Select Industry Classification"
            value={formData.category}
            onPress={() => setShowCategoryModal(true)}
            className={errorInputClass('category')}
          />
        </ValidatedField>

        <ValidatedField
          fieldKey="jobType"
          error={fieldErrors.jobType}
          onRegisterY={handleRegisterY}
        >
          <FormDropdown
            label="Employment Type"
            required
            placeholder="Select Job Type (Full-time, Part-time...)"
            value={formData.jobType}
            onPress={() => setShowJobTypeModal(true)}
            className={errorInputClass('jobType')}
          />
        </ValidatedField>

        <ValidatedField
          fieldKey="workMode"
          error={fieldErrors.workMode}
          onRegisterY={handleRegisterY}
        >
          <FormDropdown
            label="Work Mode"
            required
            placeholder="Select Work Mode"
            value={formData.workMode}
            onPress={() => setShowWorkModeModal(true)}
            className={errorInputClass('workMode')}
          />
        </ValidatedField>

        {/* Salary Range */}
        <ValidatedField
          fieldKey="salaryMax"
          error={fieldErrors.salaryMin || fieldErrors.salaryMax}
          onRegisterY={handleRegisterY}
        >
          <View className="flex-row gap-3">
            <View className="flex-1">
              <FormInput
                label="Min Salary (GHS)"
                placeholder="e.g. 1500"
                keyboardType="numeric"
                value={formData.salaryMin}
                onChangeText={(text) =>
                  handleInputChange('salaryMin', text.replace(/[^0-9.]/g, ''))
                }
                className={errorInputClass('salaryMin')}
              />
            </View>
            <View className="flex-1">
              <FormInput
                label="Max Salary (GHS)"
                placeholder="e.g. 3000"
                keyboardType="numeric"
                value={formData.salaryMax}
                onChangeText={(text) =>
                  handleInputChange('salaryMax', text.replace(/[^0-9.]/g, ''))
                }
                className={errorInputClass('salaryMax')}
              />
            </View>
          </View>
        </ValidatedField>

        {/* Location */}
        <ValidatedField
          fieldKey="region"
          error={fieldErrors.region}
          onRegisterY={handleRegisterY}
        >
          <FormDropdown
            label="Region"
            required
            placeholder="Select Region"
            value={formData.region}
            onPress={() => setShowRegionModal(true)}
            className={errorInputClass('region')}
          />
        </ValidatedField>

        <ValidatedField
          fieldKey="district"
          error={fieldErrors.district}
          onRegisterY={handleRegisterY}
        >
          <FormDropdown
            label="District"
            required
            placeholder={formData.region ? 'Select District' : 'Please select a Region first'}
            value={formData.district}
            onPress={() => setShowDistrictModal(true)}
            className={errorInputClass('district')}
          />
        </ValidatedField>

        <ValidatedField
          fieldKey="location"
          error={fieldErrors.location}
          onRegisterY={handleRegisterY}
        >
          <FormInput
            label="Specific Location / Landmark"
            required
            placeholder="e.g. East Legon, near A&C Mall"
            value={formData.location}
            onChangeText={(text) => handleInputChange('location', text)}
            className={errorInputClass('location')}
          />
        </ValidatedField>

        {/* Responsibilities, Requirements & Benefits */}
        <ValidatedField
          fieldKey="responsibilities"
          error={fieldErrors.responsibilities}
          onRegisterY={handleRegisterY}
        >
          <FormInput
            label="Key Responsibilities (One per line)"
            placeholder="e.g. Build and maintain mobile app features"
            multiline
            numberOfLines={3}
            value={formData.responsibilities}
            onChangeText={(text) => handleInputChange('responsibilities', text)}
            className={errorInputClass('responsibilities')}
          />
        </ValidatedField>

        <ValidatedField
          fieldKey="requirements"
          error={fieldErrors.requirements}
          onRegisterY={handleRegisterY}
        >
          <FormInput
            label="Requirements (One per line)"
            placeholder="e.g. 2+ years experience in React Native"
            multiline
            numberOfLines={3}
            value={formData.requirements}
            onChangeText={(text) => handleInputChange('requirements', text)}
            className={errorInputClass('requirements')}
          />
        </ValidatedField>

        <ValidatedField
          fieldKey="benefits"
          error={fieldErrors.benefits}
          onRegisterY={handleRegisterY}
        >
          <FormInput
            label="Benefits (One per line)"
            placeholder="e.g. Health Insurance, Transport Allowance"
            multiline
            numberOfLines={3}
            value={formData.benefits}
            onChangeText={(text) => handleInputChange('benefits', text)}
            className={errorInputClass('benefits')}
          />
        </ValidatedField>

        {/* Application Deadline */}
        <ValidatedField
          fieldKey="applicationDeadline"
          error={fieldErrors.applicationDeadline}
          onRegisterY={handleRegisterY}
        >
          <FormDropdown
            label="Application Deadline (Optional)"
            placeholder="Select Deadline Date"
            value={formData.applicationDeadline}
            onPress={() => setShowCalendarModal(true)}
            className={errorInputClass('applicationDeadline')}
          />
        </ValidatedField>

        {/* Reusable Promo Tier & Duration Selector */}
        {promoSection}

        {/* Submit Button */}
        <TouchableOpacity
          onPress={handleSubmit}
          disabled={isSubmitting || isPromoBlocked}
          activeOpacity={0.85}
          className={`mt-4 py-4 rounded-xl items-center justify-center ${
            isSubmitting || isPromoBlocked ? 'bg-gray-400' : 'bg-gray-900'
          }`}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text className="text-white font-bold text-base">
              {isPromoBlocked
                ? `Pay GHS ${promoBlockedAmount} Above to Proceed`
                : 'Publish Job Vacancy'}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <View className="mt-3 px-1">
        <Text className="text-xs text-gray-500 text-center pb-6 leading-relaxed">
          By clicking on Publish Job Vacancy, you accept the{' '}
          <Text
            onPress={() => router.push('/terms-and-condition' as any)}
            className="text-green-600 font-bold underline"
          >
            Terms of Use
          </Text>{' '}
          and confirm that you will abide by the Safety Tips and declare that this posting does not include any Prohibited Item.
        </Text>
      </View>
    </ScrollView>
  );
};





// import React, { useEffect, useRef, useState } from 'react';
// import {
//   View,
//   Text,
//   ScrollView,
//   TouchableOpacity,
//   Image,
//   ActivityIndicator,
//   Keyboard,
//   Platform,
// } from 'react-native';
// import { Ionicons } from '@expo/vector-icons';
// import { FormInput } from '../FormInput';
// import { FormDropdown } from '../FormDropdown';
// import { useRouter } from 'expo-router';


// interface CreateJobFormFieldsProps {
//   formData: any;
//   handleInputChange: (field: string, value: any) => void;
//   images: any[];
//   pickImages: () => Promise<void>;
//   takePhoto: () => Promise<void>;
//   removeImage: (index: number) => void;
//   setShowCategoryModal: (show: boolean) => void;
//   setShowJobTypeModal: (show: boolean) => void;
//   setShowWorkModeModal: (show: boolean) => void;
//   setShowRegionModal: (show: boolean) => void;
//   setShowDistrictModal: (show: boolean) => void;
//   setShowCalendarModal: (show: boolean) => void;
//   handleSubmit: () => Promise<void>;
//   isSubmitting: boolean;
//   handleClose: () => void;

//   promoSection?: React.ReactNode;
//   isPromoBlocked?: boolean;
//   promoBlockedAmount?: number;
// }

// export const CreateJobFormFields = ({
//   formData,
//   handleInputChange,
//   images,
//   pickImages,
//   takePhoto,
//   removeImage,
//   setShowCategoryModal,
//   setShowWorkModeModal,
//   setShowRegionModal,
//   setShowDistrictModal,
//   setShowJobTypeModal,
//   setShowCalendarModal,
//   handleSubmit,
//   isSubmitting,
//   handleClose,

//   promoSection,
//   isPromoBlocked = false,
//   promoBlockedAmount = 0,
// }: CreateJobFormFieldsProps) => {
//   const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
//   const [keyboardHeight, setKeyboardHeight] = useState(0);
//   const router = useRouter()
//   // Track Y positions of lower fields for exact auto-scrolling
//   const fieldPositions = useRef<Record<string, number>>({});

//   useEffect(() => {
//     const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
//     const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

//     const showSub = Keyboard.addListener(showEvent, (e) => {
//       setKeyboardHeight(e.endCoordinates.height);
//     });
//     const hideSub = Keyboard.addListener(hideEvent, () => {
//       setKeyboardHeight(0);
//     });

//     return () => {
//       showSub.remove();
//       hideSub.remove();
//     };
//   }, []);

//   const scrollToField = (key: string) => {
//     const y = fieldPositions.current[key];
//     if (y !== undefined) {
//       setTimeout(() => {
//         scrollViewRef.current?.scrollTo({
//           y: Math.max(0, y - 40),
//           animated: true,
//         });
//       }, 150);
//     }
//   };

//   return (
//     <ScrollView
//       ref={scrollViewRef}
//       className="flex-1 px-5 py-4 bg-white"
//       keyboardShouldPersistTaps="handled"
//       automaticallyAdjustKeyboardInsets={true}
//       showsVerticalScrollIndicator={Platform.OS === 'web'}
//       contentContainerStyle={{
//         paddingBottom: keyboardHeight > 0 ? keyboardHeight + 120 : 120,
//       }}
//     >
//       <View className="w-full max-w-2xl self-center flex-1 pt-2">
//         {/* Inline Action Bar Header */}
//         <View className="flex-row items-center justify-between pb-3 mb-2 border-b border-gray-100">
//           <View>
//             <Text className="text-gray-900 font-extrabold text-xl">
//               {formData.title ? 'Modify Vacancy' : 'Job Specifications'}
//             </Text>
//             <Text className="text-gray-400 text-xs mt-0.5 font-medium">
//               Please provide exact recruitment criteria
//             </Text>
//           </View>
//           <TouchableOpacity
//             onPress={handleClose}
//             activeOpacity={0.7}
//             className="bg-gray-100 px-3 py-1.5 rounded-full flex-row items-center"
//           >
//             <Ionicons name="close-outline" size={16} color="#4B5563" />
//             <Text className="text-gray-600 font-semibold text-xs ml-0.5">Cancel</Text>
//           </TouchableOpacity>
//         </View>

//         {/* Media Picker Banner Section */}
//         <View className="mb-4">
//           <Text className="text-black text-sm font-semibold mb-2">
//             Company Banner / Job Image ({images.length}/1)
//           </Text>
//           <ScrollView horizontal={true} showsHorizontalScrollIndicator={false} className="flex-row">
//             {images.length < 1 && (
//               <TouchableOpacity
//                 onPress={takePhoto}
//                 className="w-20 h-20 border border-gray-300 rounded-xl items-center justify-center bg-gray-100 mr-2"
//               >
//                 <Ionicons name="camera" size={24} color="#4B5563" />
//                 <Text className="text-[10px] text-gray-500 mt-0.5 font-semibold">Take Photo</Text>
//               </TouchableOpacity>
//             )}

//             {images.length < 1 && (
//               <TouchableOpacity
//                 onPress={pickImages}
//                 className="w-20 h-20 border border-gray-300 rounded-xl items-center justify-center bg-gray-100 mr-4"
//               >
//                 <Ionicons name="images" size={24} color="#4B5563" />
//                 <Text className="text-[10px] text-gray-500 mt-0.5 font-semibold">Add Gallery</Text>
//               </TouchableOpacity>
//             )}

//             {images.map((img: any, index: number) => (
//               <View key={index} className="w-24 h-20 mr-3 relative rounded-xl overflow-hidden bg-gray-100">
//                 <Image source={{ uri: img.uri }} className="w-full h-full object-cover" />
//                 <TouchableOpacity
//                   onPress={() => removeImage(index)}
//                   className="absolute top-1 right-1 bg-black/60 rounded-full w-5 h-5 items-center justify-center"
//                 >
//                   <Ionicons name="close-circle" size={16} color="#FFF" />
//                 </TouchableOpacity>
//               </View>
//             ))}
//           </ScrollView>
//         </View>

//         {/* Company Information Inputs */}
//         <FormInput
//           label="Company Name"
//           required
//           placeholder="e.g. MTN Ghana or Retail Shop"
//           value={formData.companyName}
//           onChangeText={(text) => handleInputChange('companyName', text)}
//         />

//         <FormInput
//           label="Job Position Title"
//           required
//           placeholder="e.g. Junior Front-End Developer"
//           value={formData.title}
//           onChangeText={(text) => handleInputChange('title', text)}
//         />

//         <FormInput
//           label="Core Job Description"
//           required
//           placeholder="Outline day-to-day duties..."
//           multiline
//           numberOfLines={4}
//           value={formData.description}
//           onChangeText={(text) => handleInputChange('description', text)}
//         />

//         <FormInput
//           label="Contact Phone Number"
//           placeholder="e.g. 0244000000 (Optional)"
//           keyboardType="phone-pad"
//           maxLength={10}
//           value={formData.phoneNumber}
//           onChangeText={(text) => handleInputChange('phoneNumber', text)}
//         />

//         <FormInput
//           label="Application Email Address"
//           placeholder="e.g. careers@company.com (Optional)"
//           keyboardType="email-address"
//           value={formData.emailForApplications}
//           onChangeText={(text) => handleInputChange('emailForApplications', text)}
//         />

//         {/* Dropdowns */}
//         <FormDropdown
//           label="Job Category / Industry"
//           required
//           placeholder="Select Industry Classification"
//           value={formData.category}
//           onPress={() => setShowCategoryModal(true)}
//         />

//         <FormDropdown
//           label="Employment Type"
//           required
//           placeholder="Select Job Type (Full-time, Part-time...)"
//           value={formData.jobType}
//           onPress={() => setShowJobTypeModal(true)}
//         />

//         <FormDropdown
//           label="Work Mode"
//           required
//           placeholder="Select Work Mode"
//           value={formData.workMode}
//           onPress={() => setShowWorkModeModal(true)}
//         />

//         {/* Salary Range */}
//         <View className="flex-row gap-3">
//           <View className="flex-1">
//             <FormInput
//               label="Min Salary (GHS)"
//               placeholder="e.g. 1500"
//               keyboardType="numeric"
//               value={formData.salaryMin}
//               onChangeText={(text) => handleInputChange('salaryMin', text)}
//             />
//           </View>
//           <View className="flex-1">
//             <FormInput
//               label="Max Salary (GHS)"
//               placeholder="e.g. 3000"
//               keyboardType="numeric"
//               value={formData.salaryMax}
//               onChangeText={(text) => handleInputChange('salaryMax', text)}
//             />
//           </View>
//         </View>

//         {/* Location */}
//         <FormDropdown
//           label="Region"
//           required
//           placeholder="Select Region"
//           value={formData.region}
//           onPress={() => setShowRegionModal(true)}
//         />

//         <FormDropdown
//           label="District"
//           required
//           placeholder={formData.region ? 'Select District' : 'Please select a Region first'}
//           value={formData.district}
//           onPress={() => setShowDistrictModal(true)}
//         />

//         <View
//           onLayout={(e) => {
//             fieldPositions.current.location = e.nativeEvent.layout.y;
//           }}
//         >
//           <FormInput
//             label="Specific Location / Landmark"
//             required
//             placeholder="e.g. East Legon, near A&C Mall"
//             value={formData.location}
//             onChangeText={(text) => handleInputChange('location', text)}
//             onFocus={() => scrollToField('location')}
//           />
//         </View>

//         {/* Responsibilities, Requirements & Benefits */}
//         <View
//           onLayout={(e) => {
//             fieldPositions.current.responsibilities = e.nativeEvent.layout.y;
//           }}
//         >
//           <FormInput
//             label="Key Responsibilities (One per line)"
//             placeholder="e.g. Build and maintain mobile app features"
//             multiline
//             numberOfLines={3}
//             value={formData.responsibilities}
//             onChangeText={(text) => handleInputChange('responsibilities', text)}
//             onFocus={() => scrollToField('responsibilities')}
//           />
//         </View>

//         <View
//           onLayout={(e) => {
//             fieldPositions.current.requirements = e.nativeEvent.layout.y;
//           }}
//         >
//           <FormInput
//             label="Requirements (One per line)"
//             placeholder="e.g. 2+ years experience in React Native"
//             multiline
//             numberOfLines={3}
//             value={formData.requirements}
//             onChangeText={(text) => handleInputChange('requirements', text)}
//             onFocus={() => scrollToField('requirements')}
//           />
//         </View>

//         <View
//           onLayout={(e) => {
//             fieldPositions.current.benefits = e.nativeEvent.layout.y;
//           }}
//         >
//           <FormInput
//             label="Benefits (One per line)"
//             placeholder="e.g. Health Insurance, Transport Allowance"
//             multiline
//             numberOfLines={3}
//             value={formData.benefits}
//             onChangeText={(text) => handleInputChange('benefits', text)}
//             onFocus={() => scrollToField('benefits')}
//           />
//         </View>

//         {/* Application Deadline */}
//         <FormDropdown
//           label="Application Deadline (Optional)"
//           placeholder="Select Deadline Date"
//           value={formData.applicationDeadline}
//           onPress={() => setShowCalendarModal(true)}
//         />
//         {/* Reusable Promo Tier & Duration Selector */}
//         {promoSection}

//         {/* Submit Button */}
//         <TouchableOpacity
//           onPress={handleSubmit}
//           disabled={isSubmitting || isPromoBlocked}
//           activeOpacity={0.85}
//           className={`mt-4 py-4 rounded-xl items-center justify-center ${isSubmitting || isPromoBlocked ? 'bg-gray-400' : 'bg-gray-900'
//             }`}
//         >
//           {isSubmitting ? (
//             <ActivityIndicator color="#FFFFFF" />
//           ) : (
//             <Text className="text-white font-bold text-base">
//               {isPromoBlocked
//                 ? `Pay GHS ${promoBlockedAmount} Above to Proceed`
//                 : 'Publish Job Vacancy'}
//             </Text>
//           )}
//         </TouchableOpacity>

//       </View>

//       <View className="mt-3 px-1">
//         <Text className="text-xs text-gray-500 text-center pb-6 leading-relaxed">
//           By clicking on Publish Job Vacancy, you accept the {' '}
//           <Text
//             onPress={() => router.push('/terms-and-condition' as any)}
//             className="text-green-600 font-bold underline"
//           >
//             Terms of Use
//           </Text>{' '}
//           and confirm that you will abide by the Safety Tips and declare that this posting does not include any Prohibited Item.
//         </Text>
//       </View>
//     </ScrollView>
//   );
// };
