import React, { useState, useEffect, useRef, ComponentRef } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  ScrollView,
  Platform,
  Keyboard,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  useAudioRecorder,
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
} from 'expo-audio';
import { useReportModalStore } from '../../stores/useReportModalStore';
import useReports from '../../hooks/useReports';
import { ReportReason } from '../../types';
import { useAuth } from '../../contexts/authContext';
import { useRouter } from 'expo-router';
import { ChatAudioMessage } from '../chat/ChatAudioMessage';

const MAX_RECORDING_SECONDS = 60;

const REASONS: { label: string; value: ReportReason }[] = [
  { label: 'Scam / Fraudulent activity', value: 'scam' },
  { label: 'Inappropriate or explicit content', value: 'inappropriate_content' },
  { label: 'Fake item / Counterfeit listing', value: 'fake_item' },
  { label: 'Harassment or hate speech', value: 'harassment' },
  { label: 'Other rules violations', value: 'other' },
];

export default function GlobalReportModal() {
  const router = useRouter();
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);

  // Treat wide screens (laptop/desktop web) as centered modal; narrow screens as bottom sheet
  const isDesktop = Platform.OS === 'web' && width >= 640;

  const { isOpen, targetType, targetId, closeReportModal } = useReportModalStore();
  const { createReport, isCreatingReport } = useReports();

  const [reason, setReason] = useState<ReportReason | null>(null);
  const [description, setDescription] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  // Audio recording state
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState(0);

  // Track exact keyboard height on mobile (especially reliable inside <Modal>)
  useEffect(() => {
    if (Platform.OS === 'web') return;

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates.height);
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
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
    if (isOpen && !user) {
      closeReportModal();
      router.push('/(auth)');
    }
  }, [isOpen, user]);

  const stopRecording = async (finalSeconds?: number) => {
    try {
      await audioRecorder.stop();
      setIsRecording(false);
      const duration = finalSeconds ?? recordSeconds;
      setAudioDuration(Math.max(1, Math.min(duration, MAX_RECORDING_SECONDS)));
      setAudioUri(audioRecorder.uri);

      await setAudioModeAsync({
        allowsRecording: false,
      });
    } catch (err) {
      setIsRecording(false);
    }
  };

  // Live timer while recording with 60-second auto-stop
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordSeconds((prev) => {
          const next = prev + 1;
          if (next >= MAX_RECORDING_SECONDS) {
            stopRecording(MAX_RECORDING_SECONDS);
            return MAX_RECORDING_SECONDS;
          }
          return next;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  if (!isOpen || !targetType || !targetId || !user) return null;

  const startRecording = async () => {
    try {
      const status = await AudioModule.requestRecordingPermissionsAsync();
      if (!status.granted) {
        Alert.alert('Permission Required', 'Microphone access is needed to record a voice report.');
        return;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
      setRecordSeconds(0);
      setIsRecording(true);
    } catch (err) {
      Alert.alert('Recording Error', 'Could not start audio recording.');
    }
  };

  const deleteRecording = () => {
    setAudioUri(null);
    setAudioDuration(0);
    setRecordSeconds(0);
  };

  const handleClose = async () => {
    if (isRecording) {
      await audioRecorder.stop();
      setIsRecording(false);
    }
    setReason(null);
    setDescription('');
    setKeyboardHeight(0);
    deleteRecording();
    closeReportModal();
  };

  const handleSubmit = () => {
    if (isRecording) {
      Alert.alert('Recording in Progress', 'Please stop your voice recording before submitting.');
      return;
    }

    if (!reason) {
      Alert.alert('Required', 'Please select a reason for reporting.');
      return;
    }

    createReport(
      {
        targetType,
        targetId,
        reason,
        description: description.trim() || undefined,
        audioUri: audioUri || undefined,
        audioDuration: audioUri ? audioDuration : undefined,
      },
      {
        onSuccess: () => {
          Alert.alert('Report Submitted', 'Thank you. Our safety team will review this item.');
          handleClose();
        },
        onError: (err: any) => {
          Alert.alert('Error', err?.response?.data?.message || 'Failed to submit report. Please try again.');
        },
      }
    );
  };

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
  };

  return (
    <Modal
      visible={isOpen}
      animationType={isDesktop ? 'fade' : 'slide'}
      transparent
      onRequestClose={handleClose}
    >
      <View
        className={`flex-1 bg-black/50 ${
          isDesktop ? 'justify-center items-center p-4' : 'justify-end'
        }`}
        style={!isDesktop && keyboardHeight > 0 ? { paddingBottom: keyboardHeight } : undefined}
      >
        {/* Backdrop close */}
        <TouchableOpacity
          activeOpacity={1}
          onPress={handleClose}
          className="absolute inset-0"
        />

        {/* Modal Card */}
        <View
          className={`bg-white px-5 pt-6 pb-6 shadow-xl ${
            isDesktop
              ? 'w-full max-w-lg rounded-2xl max-h-[85%]'
              : 'w-full rounded-t-3xl max-h-[88%]'
          }`}
        >
          {/* Header */}
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-xl font-bold text-gray-900">Report {targetType}</Text>
            <TouchableOpacity onPress={handleClose} className="p-1">
              <Text className="text-sm font-semibold text-gray-500">Cancel</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            ref={scrollViewRef}
            showsVerticalScrollIndicator={true}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 16 }}
          >
            <Text className="text-xs text-gray-500 mb-4">
              Help us protect our marketplace ecosystem. Select a fitting reason below:
            </Text>

            {/* Reason Selectable Options */}
            <View className="gap-2 mb-5">
              {REASONS.map((item) => {
                const isSelected = reason === item.value;
                return (
                  <TouchableOpacity
                    key={item.value}
                    onPress={() => setReason(item.value)}
                    className={`flex-row items-center justify-between p-3.5 rounded-xl border ${
                      isSelected ? 'border-blue-600 bg-blue-50' : 'border-gray-200 bg-gray-50'
                    }`}
                  >
                    <Text
                      className={`text-sm ${
                        isSelected ? 'text-blue-700 font-semibold' : 'text-gray-800'
                      }`}
                    >
                      {item.label}
                    </Text>
                    <View
                      className={`w-4 h-4 rounded-full border items-center justify-center ${
                        isSelected ? 'border-blue-600' : 'border-gray-400'
                      }`}
                    >
                      {isSelected && <View className="w-2 h-2 rounded-full bg-blue-600" />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Optional Text Details */}
            <Text className="text-sm font-semibold text-gray-800 mb-2">
              Additional context (Optional)
            </Text>
            <TextInput
              multiline
              numberOfLines={3}
              maxLength={500}
              placeholder="Provide specific details about your issue..."
              value={description}
              onChangeText={setDescription}
              onFocus={() => {
                setTimeout(() => {
                  scrollViewRef.current?.scrollToEnd({ animated: true });
                }, 150);
              }}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm text-gray-900 mb-4 h-20"
              style={{ textAlignVertical: 'top' }}
            />

              {/* Voice Note Recorder / Preview */}
            <Text className="text-sm font-semibold text-gray-800 mb-2">
              Voice evidence (Optional, max 1 min)
            </Text>

            {!audioUri ? (
              <TouchableOpacity
                onPress={isRecording ? () => stopRecording() : startRecording}
                className={`flex-row items-center justify-between p-3.5 rounded-xl border mb-6 ${
                  isRecording
                    ? 'bg-red-50 border-red-300'
                    : 'bg-gray-50 border-gray-200'
                }`}
              >
                <View className="flex-row items-center gap-2.5">
                  <View
                    className={`w-8 h-8 rounded-full items-center justify-center ${
                      isRecording ? 'bg-red-600' : 'bg-blue-100'
                    }`}
                  >
                    <Ionicons
                      name={isRecording ? 'stop' : 'mic'}
                      size={16}
                      color={isRecording ? '#FFF' : '#2563EB'}
                    />
                  </View>
                  <Text
                    className={`text-sm font-medium ${
                      isRecording ? 'text-red-700' : 'text-gray-700'
                    }`}
                  >
                    {isRecording ? 'Recording... Tap to stop' : 'Record a voice note'}
                  </Text>
                </View>

                {isRecording && (
                  <Text className="text-xs font-bold text-red-600">
                    {formatTimer(recordSeconds)} / 1:00
                  </Text>
                )}
              </TouchableOpacity>
                ) : (
              <View className="bg-blue-50/60 border border-blue-200 rounded-xl p-3 mb-6">
                <Text className="text-[11px] font-medium text-blue-700 mb-2">
                  Preview your voice note before sending (or tap trash to re-record):
                </Text>
                <View className="flex-row items-center justify-between bg-white border border-gray-200 rounded-xl p-2">
                  <ChatAudioMessage
                    fileUrl={audioUri}
                    duration={audioDuration}
                    isPeer={true}
                  />
                  <TouchableOpacity
                    onPress={deleteRecording}
                    className="p-2 bg-red-50 rounded-full"
                    accessibilityLabel="Delete voice note"
                  >
                    <Ionicons name="trash-outline" size={18} color="#DC2626" />
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Submit Button */}
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={isCreatingReport}
              className={`w-full h-12 rounded-xl items-center justify-center ${
                isCreatingReport ? 'bg-blue-400' : 'bg-blue-600'
              }`}
            >
              {isCreatingReport ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text className="text-white text-base font-bold">Submit Safety Report</Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}





// import React, { useState, useEffect } from 'react';
// import { View, Text, Modal, TouchableOpacity, TextInput, ActivityIndicator, Alert } from 'react-native';
// import { useReportModalStore } from '../../stores/useReportModalStore';
// import useReports from '../../hooks/useReports';
// import { ReportReason } from '../../types';
// import { useAuth } from '../../contexts/authContext';
// import { useRouter } from 'expo-router';

// const REASONS: { label: string; value: ReportReason }[] = [
//   { label: 'Scam / Fraudulent activity', value: 'scam' },
//   { label: 'Inappropriate or explicit content', value: 'inappropriate_content' },
//   { label: 'Fake item / Counterfeit listing', value: 'fake_item' },
//   { label: 'Harassment or hate speech', value: 'harassment' },
//   { label: 'Other rules violations', value: 'other' },
// ];

// export default function GlobalReportModal() {
//   const router = useRouter();
//   const { user } = useAuth(); 
  
//   const { isOpen, targetType, targetId, closeReportModal } = useReportModalStore();
//   const { createReport, isCreatingReport } = useReports();
  
//   const [reason, setReason] = useState<ReportReason | null>(null);
//   const [description, setDescription] = useState('');

//   useEffect(() => {
//     if (isOpen && !user) {
//       closeReportModal();
//       router.push('/(auth)');
//     }
//   }, [isOpen, user]);

//   if (!isOpen || !targetType || !targetId || !user) return null;

//   const handleClose = () => {
//     setReason(null);
//     setDescription('');
//     closeReportModal();
//   };

//   const handleSubmit = () => {
//     if (!reason) {
//       Alert.alert('Required', 'Please select a reason for reporting.');
//       return;
//     }

//     createReport(
//       {
//         targetType,
//         targetId,
//         reason,
//         description: description.trim() || undefined,
//       },
//       {
//         onSuccess: () => {
//           Alert.alert('Report Submitted', 'Thank you. Our safety team will review this item.');
//           handleClose();
//         },
//         onError: (err: any) => {
//           Alert.alert('Error', err?.response?.data?.message || 'Failed to submit report. Please try again.');
//         },
//       }
//     );
//   };

//   return (
//     <Modal visible={isOpen} animationType="slide" transparent>
//       <View className="flex-1 bg-black/50 justify-end">
//         {/* Backdrop close */}
//         <TouchableOpacity activeOpacity={1} className="flex-1" onPress={handleClose} />
        
//         {/* Modal Container */}
//         <View className="bg-white rounded-t-3xl px-5 pt-6 pb-8 max-h-[85%]">
//           <View className="flex-row items-center justify-between mb-4">
//             <Text className="text-xl font-bold text-gray-900">Report {targetType}</Text>
//             <TouchableOpacity onPress={handleClose}>
//               <Text className="text-sm font-semibold text-gray-500">Cancel</Text>
//             </TouchableOpacity>
//           </View>

//           <Text className="text-xs text-gray-500 mb-4">
//             Help us protect our marketplace ecosystem. Select a fitting reason below:
//           </Text>

//           {/* Reason Selectable Options */}
//           <View className="space-y-2 ">
//             {REASONS.map((item) => {
//               const isSelected = reason === item.value;
//               return (
//                 <TouchableOpacity
//                   key={item.value}
//                   onPress={() => setReason(item.value)}
//                   className={`flex-row items-center justify-between p-3.5 rounded-xl border ${
//                     isSelected ? 'border-blue-600 bg-blue-50' : 'border-gray-200 bg-gray-50'
//                   }`}
//                 >
//                   <Text className={`text-sm ${isSelected ? 'text-blue-700 font-semibold' : 'text-gray-800'}`}>
//                     {item.label}
//                   </Text>
//                   <View className={`w-4 h-4 rounded-full border items-center justify-center ${isSelected ? 'border-blue-600' : 'border-gray-400'}`}>
//                     {isSelected && <View className="w-2 h-2 rounded-full bg-blue-600" />}
//                   </View>
//                 </TouchableOpacity>
//               );
//             })}
//           </View>

//           {/* Optional Details Input */}
//           <Text className="text-sm font-semibold text-gray-800 ">Additional context (Optional)</Text>
//           <TextInput
//             multiline
//             numberOfLines={3}
//             maxLength={500}
//             placeholder="Provide specific details about your issue..."
//             value={description}
//             onChangeText={setDescription}
//             className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm text-gray-900 text-top mb-6 h-20"
//             style={{ textAlignVertical: 'top' }}
//           />

//           {/* Submit Button */}
//           <TouchableOpacity
//             onPress={handleSubmit}
//             disabled={isCreatingReport}
//             className={`w-full h-12 rounded-xl items-center mb-6 justify-center ${isCreatingReport ? 'bg-blue-400' : 'bg-blue-600'}`}
//           >
//             {isCreatingReport ? (
//               <ActivityIndicator color="#fff" size="small" />
//             ) : (
//               <Text className="text-white text-base font-bold">Submit Safety Report</Text>
//             )}
//           </TouchableOpacity>
//         </View>
//       </View>
//     </Modal>
//   );
// }
