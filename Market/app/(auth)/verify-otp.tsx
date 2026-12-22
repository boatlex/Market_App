import React, { useState, useRef, useEffect } from 'react';
import {
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  Alert,
  ScrollView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import SafeScreen from '../../components/SafeScreen';
import SupportButton from '../../components/auth/SupportButton';
import { useAuth } from '../../contexts/authContext';
import { openSupportOptions } from '../../lib/utils';

const VerifyOTPScreen = () => {
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email?: string | string[] }>();
  const resolvedEmail = Array.isArray(email) ? email[0] : email;

  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [resendCooldown, setResendCooldown] = useState(60);

  const inputs = useRef<Array<React.ComponentRef<typeof TextInput> | null>>([]);

  const { verifyOTPMutation } = useAuth();

  const webInputReset =
    Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : undefined;

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const showAlert = (title: string, message: string, onOk?: () => void) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}\n\n${message}`);
      onOk?.();
    } else {
      Alert.alert(title, message, [{ text: 'OK', onPress: onOk }]);
    }
  };

  const handleOtpSupport = () => {
    openSupportOptions({
      title: 'Need Help?',
      description: "Didn't receive your verification code? Contact our support team.",
      message: `Hello, I need help verifying my OTP code${resolvedEmail ? ` for ${resolvedEmail}` : ''}.`,
      emailSubject: 'OTP Verification Help',
    });
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const handleOtpChange = (text: string, index: number) => {
    const cleanedText = text.replace(/[^0-9]/g, '');
    if (cleanedText.length > 1) {
      const pastedDigits = cleanedText.split('').slice(0, 6);

      const newOtp = [...otp];
      for (let i = 0; i < pastedDigits.length; i++) {
        if (index + i < 6) {
          newOtp[index + i] = pastedDigits[i];
        }
      }
      setOtp(newOtp);

      const targetIndex = Math.min(index + pastedDigits.length - 1, 5);
      inputs.current[targetIndex]?.focus();
      return;
    }

    const newOtp = [...otp];
    newOtp[index] = cleanedText;
    setOtp(newOtp);

    if (cleanedText && index < 5) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputs.current[index - 1]?.focus();

      const newOtp = [...otp];
      newOtp[index - 1] = '';
      setOtp(newOtp);
    }
  };

  const handleVerification = () => {
    const fullOtpString = otp.join('');

    if (!resolvedEmail) {
      showAlert('Error', 'Missing email info. Please go back and try again.');
      return;
    }

    if (fullOtpString.length < 6) {
      showAlert('Error', 'Please fill out all 6 verification digits.');
      return;
    }

    Keyboard.dismiss();

    verifyOTPMutation.mutate(
      {
        email: resolvedEmail.toLowerCase().trim(),
        otp: fullOtpString,
      },
      {
        onSuccess: (data) => {
          showAlert('Success', data.message || 'OTP verified successfully!', () => {
            router.replace('/(tabs)');
          });
        },
        onError: (error: any) => {
          const backendMessage =
            error.response?.data?.message ||
            'OTP verification failed. Please check the code and try again.';
          showAlert('Verification Failed', backendMessage);
        },
      }
    );
  };

  const isPending = verifyOTPMutation.isPending;

  return (
    <SafeScreen>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        enabled={Platform.OS !== 'web'}
        className="flex-1 bg-white"
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingVertical: 32,
          }}
          showsVerticalScrollIndicator={Platform.OS === 'web'}
          keyboardShouldPersistTaps="handled"
        >
          <TouchableWithoutFeedback
            onPress={Keyboard.dismiss}
            disabled={Platform.OS === 'web'}
          >
            <View className="w-full md:max-w-md md:mx-auto px-6">
              {/* Top Support Bar */}
              <View className="flex-row justify-end mb-4">
                <SupportButton
                  title="Need Help?"
                  description="Didn't receive your verification code? Contact our support team."
                  message={`Hello, I need help verifying my OTP code${resolvedEmail ? ` for ${resolvedEmail}` : ''}.`}
                  emailSubject="OTP Verification Help"
                  disabled={isPending}
                />
              </View>

              <Text className="text-3xl font-bold text-slate-800 mb-2">
                Verify OTP
              </Text>

              <Text className="text-base text-slate-500 mb-8 leading-6">
                Enter the 6-digit authentication code sent to{' '}
                <Text className="font-semibold text-slate-700">
                  {resolvedEmail || 'your email'}
                </Text>
                . Check your spam folder if you don't see it.
              </Text>

              {/* 6-Digit Input Matrix Wrapper */}
              <View className="flex-row justify-between gap-2 mb-8">
                {otp.map((digit, index) => (
                  <TextInput
                    key={index}
                    ref={(ref) => {
                      inputs.current[index] = ref;
                    }}
                    style={webInputReset}
                    className="flex-1 h-14 border-2 border-slate-200 rounded-xl text-center text-xl font-bold bg-slate-50 text-slate-800 focus:border-blue-500"
                    maxLength={6}
                    keyboardType="number-pad"
                    textContentType="oneTimeCode"
                    autoComplete="one-time-code"
                    value={digit}
                    onChangeText={(text) => handleOtpChange(text, index)}
                    onKeyPress={(e) => handleKeyPress(e, index)}
                    editable={!isPending}
                  />
                ))}
              </View>

              {/* Verification Trigger Button */}
              <TouchableOpacity
                className={`h-12 rounded-lg justify-center items-center mb-5 ${
                  isPending ? 'bg-blue-300' : 'bg-blue-600 active:bg-blue-700'
                }`}
                onPress={handleVerification}
                disabled={isPending}
              >
                {isPending ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="text-white text-base font-semibold">
                    Verify Code
                  </Text>
                )}
              </TouchableOpacity>

              {/* Resend Timer / Support Prompt */}
              <View className="items-center mb-4">
                {resendCooldown > 0 ? (
                  <Text className="text-xs text-slate-400">
                    Didn't get the code? You can request help or retry in{' '}
                    <Text className="font-bold text-slate-600">
                      {resendCooldown}s
                    </Text>
                  </Text>
                ) : (
                  <TouchableOpacity onPress={handleOtpSupport} disabled={isPending}>
                    <Text className="text-xs text-blue-600 font-semibold underline">
                      Still didn't receive the code? Contact Support
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity onPress={handleBack} disabled={isPending}>
                <Text className="text-blue-600 text-center text-sm font-medium">
                  Back
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeScreen>
  );
};

export default VerifyOTPScreen;


// import React, { useState, useRef, useEffect } from 'react';
// import {
//   Text,
//   View,
//   TextInput,
//   TouchableOpacity,
//   ActivityIndicator,
//   KeyboardAvoidingView,
//   Platform,
//   TouchableWithoutFeedback,
//   Keyboard,
//   Alert,
//   ScrollView,
//   Linking,
// } from 'react-native';
// import { Ionicons } from '@expo/vector-icons';
// import { useLocalSearchParams, useRouter } from 'expo-router';
// import SafeScreen from '../../components/SafeScreen';
// import { useAuth } from '../../contexts/authContext';

// const SUPPORT_WHATSAPP = '233XXXXXXXXX'; // Replace with your support number in 233 format (no +)
// const SUPPORT_EMAIL = 'support@ghanamarketplace.com'; // Replace with your official support email

// const VerifyOTPScreen = () => {
//   const router = useRouter();
//   const { email } = useLocalSearchParams<{ email: string }>();

//   const [otp, setOtp] = useState(['', '', '', '', '', '']);
//   const [resendCooldown, setResendCooldown] = useState(60);

//   // References for shifting focus automatically across inputs
//   const inputs = useRef<Array<React.ComponentRef<typeof TextInput> | null>>([]);

//   const { verifyOTPMutation } = useAuth();

//   useEffect(() => {
//     if (resendCooldown <= 0) return;
//     const timer = setInterval(() => {
//       setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
//     }, 1000);
//     return () => clearInterval(timer);
//   }, [resendCooldown]);

//   const showAlert = (title: string, message: string, onOk?: () => void) => {
//     if (Platform.OS === 'web') {
//       window.alert(`${title}\n\n${message}`);
//       onOk?.();
//     } else {
//       Alert.alert(title, message, [{ text: 'OK', onPress: onOk }]);
//     }
//   };

//   const handleNeedHelp = () => {
//     const message = `Hello, I need help verifying my OTP code${email ? ` for ${email}` : ''}.`;
//     const whatsappUrl = `https://wa.me{SUPPORT_WHATSAPP}?text=/${encodeURIComponent(message)}`;
//     const mailUrl = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('OTP Verification Help')}&body=${encodeURIComponent(message)}`;

//     if (Platform.OS === 'web') {
//       window.open(whatsappUrl, '_blank');
//       return;
//     }

//     Alert.alert(
//       'Need Help?',
//       "Didn't receive your verification code? Contact our support team.",
//       [
//         { text: 'Cancel', style: 'cancel' },
//         {
//           text: 'WhatsApp Support',
//           onPress: () => {
//             Linking.canOpenURL(whatsappUrl)
//               .then((supported) => Linking.openURL(supported ? whatsappUrl : mailUrl))
//               .catch(() => Linking.openURL(mailUrl));
//           },
//         },
//         {
//           text: 'Send Email',
//           onPress: () => Linking.openURL(mailUrl),
//         },
//       ]
//     );
//   };

//   const handleBack = () => {
//     if (router.canGoBack()) {
//       router.back();
//     } else {
//       router.replace('/');
//     }
//   };

//   const handleOtpChange = (text: string, index: number) => {
//     const cleanedText = text.replace(/[^0-9]/g, '');
//     if (cleanedText.length > 1) {
//       const pastedDigits = cleanedText.split('').slice(0, 6);

//       const newOtp = [...otp];
//       for (let i = 0; i < pastedDigits.length; i++) {
//         if (index + i < 6) {
//           newOtp[index + i] = pastedDigits[i];
//         }
//       }
//       setOtp(newOtp);

//       const targetIndex = Math.min(index + pastedDigits.length - 1, 5);
//       inputs.current[targetIndex]?.focus();
//       return;
//     }

//     const newOtp = [...otp];
//     newOtp[index] = cleanedText;
//     setOtp(newOtp);

//     if (cleanedText && index < 5) {
//       inputs.current[index + 1]?.focus();
//     }
//   };

//   const handleKeyPress = (e: any, index: number) => {
//     if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
//       inputs.current[index - 1]?.focus();

//       const newOtp = [...otp];
//       newOtp[index - 1] = '';
//       setOtp(newOtp);
//     }
//   };

//   const handleVerification = () => {
//     const fullOtpString = otp.join('');

//     if (!email) {
//       showAlert('Error', 'Missing email info. Please go back and try again.');
//       return;
//     }

//     if (fullOtpString.length < 6) {
//       showAlert('Error', 'Please fill out all 6 verification digits.');
//       return;
//     }

//     Keyboard.dismiss();

//     verifyOTPMutation.mutate(
//       {
//         email: email.toLowerCase().trim(),
//         otp: fullOtpString,
//       },
//       {
//         onSuccess: (data) => {
//           showAlert('Success', data.message || 'OTP verified successfully!');
//         },
//         onError: (error: any) => {
//           const backendMessage =
//             error.response?.data?.message ||
//             'OTP verification failed. Please check the code and try again.';
//           showAlert('Verification Failed', backendMessage);
//         },
//       }
//     );
//   };

//   const isPending = verifyOTPMutation.isPending;

//   return (
//     <SafeScreen>
//       <KeyboardAvoidingView
//         behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
//         enabled={Platform.OS !== 'web'}
//         className="flex-1 bg-white"
//       >
//         <ScrollView
//           className="flex-1"
//           contentContainerStyle={{
//             flexGrow: 1,
//             justifyContent: 'center',
//             paddingVertical: 32,
//           }}
//           showsVerticalScrollIndicator={Platform.OS === 'web'}
//           keyboardShouldPersistTaps="handled"
//         >
//           <TouchableWithoutFeedback
//             onPress={Keyboard.dismiss}
//             disabled={Platform.OS === 'web'}
//           >
//             <View className="w-full md:max-w-md md:mx-auto px-6">
//               {/* Top Support Bar */}
//               <View className="flex-row justify-end mb-4">
//                 <TouchableOpacity
//                   onPress={handleNeedHelp}
//                   activeOpacity={0.7}
//                   hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
//                   className="flex-row items-center gap-1"
//                 >
//                   <Ionicons name="help-circle-outline" size={18} color="#4B5563" />
//                   <Text className="text-gray-600 font-medium text-xs underline">
//                     Need Help?
//                   </Text>
//                 </TouchableOpacity>
//               </View>

//               <Text className="text-3xl font-bold text-slate-800 mb-2">
//                 Verify OTP
//               </Text>

//               <Text className="text-base text-slate-500 mb-8 leading-6">
//                 Enter the 6-digit authentication code sent to{' '}
//                 <Text className="font-semibold text-slate-700">
//                   {email || 'your email'}
//                 </Text>
//                 . Check your spam folder if you don't see it.
//               </Text>

           
//               {/* 6-Digit Input Matrix Wrapper */}
//               <View className="flex-row justify-between gap-2 mb-8">
//                 {otp.map((digit, index) => (
//                   <TextInput
//                     key={index}
//                     ref={(ref) => {
//                       inputs.current[index] = ref;
//                     }}
//                     className="flex-1 h-14 border-2 border-slate-200 rounded-xl text-center text-xl font-bold bg-slate-50 text-slate-800 focus:border-blue-500"
//                     maxLength={6}
//                     keyboardType="number-pad"
//                     textContentType="oneTimeCode"
//                     autoComplete="one-time-code"
//                     value={digit}
//                     onChangeText={(text) => handleOtpChange(text, index)}
//                     onKeyPress={(e) => handleKeyPress(e, index)}
//                     editable={!isPending}
//                   />
//                 ))}
//               </View>


//               {/* Verification Trigger Button */}
//               <TouchableOpacity
//                 className={`h-12 rounded-lg justify-center items-center mb-5 ${isPending ? 'bg-blue-300' : 'bg-blue-600 active:bg-blue-700'
//                   }`}
//                 onPress={handleVerification}
//                 disabled={isPending}
//               >
//                 {isPending ? (
//                   <ActivityIndicator color="#fff" />
//                 ) : (
//                   <Text className="text-white text-base font-semibold">
//                     Verify Code
//                   </Text>
//                 )}
//               </TouchableOpacity>

//               {/* Resend Timer / Support Prompt */}
//               <View className="items-center mb-4">
//                 {resendCooldown > 0 ? (
//                   <Text className="text-xs text-slate-400">
//                     Didn't get the code? You can request help or retry in{' '}
//                     <Text className="font-bold text-slate-600">
//                       {resendCooldown}s
//                     </Text>
//                   </Text>
//                 ) : (
//                   <TouchableOpacity onPress={handleNeedHelp} disabled={isPending}>
//                     <Text className="text-xs text-blue-600 font-semibold underline">
//                       Still didn't receive the code? Contact Support
//                     </Text>
//                   </TouchableOpacity>
//                 )}
//               </View>

//               <TouchableOpacity onPress={handleBack} disabled={isPending}>
//                 <Text className="text-blue-600 text-center text-sm font-medium">
//                   Back
//                 </Text>
//               </TouchableOpacity>
//             </View>
//           </TouchableWithoutFeedback>
//         </ScrollView>
//       </KeyboardAvoidingView>
//     </SafeScreen>
//   );
// };

// export default VerifyOTPScreen;



