import {
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Pressable,
  ActivityIndicator,
  Alert,
  Platform,
  Linking,
  Keyboard,
} from 'react-native';
import React, { useState, useRef } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../contexts/authContext';

const SUPPORT_WHATSAPP = '233XXXXXXXXX'; // Replace with your support number in 233 format (no +)
const SUPPORT_EMAIL = 'support@ghanamarketplace.com'; // Replace with your official support email

const Login = () => {
  const [isEmailFocus, setIsEmailFocus] = useState(false);
  const [isPasswordFocus, setIsPasswordFocus] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const router = useRouter();
  const { loginMutation } = useAuth();

  const emailRef = useRef('');
  const passwordRef = useRef('');
  const passwordInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const webInputReset = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : undefined;

  const showAlert = (title: string, message: string, onOk?: () => void) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}\n\n${message}`);
      onOk?.();
    } else {
      Alert.alert(title, message, [{ text: 'OK', onPress: onOk }]);
    }
  };

  const handleNeedHelp = () => {
    const message = 'Hello, I need help signing in to my account on the app.';
    const whatsappUrl = `https://wa.me{SUPPORT_WHATSAPP}?text=${encodeURIComponent(message)}`;
    const mailUrl = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Login Help')}&body=${encodeURIComponent(message)}`;

    if (Platform.OS === 'web') {
      window.open(whatsappUrl, '_blank');
      return;
    }

    Alert.alert(
      'Need Some Help?',
      'Contact our support team for assistance with signing in.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'WhatsApp Support',
          onPress: () => {
            Linking.canOpenURL(whatsappUrl)
              .then((supported) => Linking.openURL(supported ? whatsappUrl : mailUrl))
              .catch(() => Linking.openURL(mailUrl));
          },
        },
        {
          text: 'Send Email',
          onPress: () => Linking.openURL(mailUrl),
        },
      ]
    );
  };

  const handleLogin = () => {
    const email = emailRef.current.trim();
    const password = passwordRef.current;

    if (!email || !password) {
      showAlert('Input Required', 'Please fill in both email and password fields.');
      return;
    }

    Keyboard.dismiss();

    loginMutation.mutate(
      { email, password },
      {
        onSuccess: (data) => {
          showAlert('Welcome!', data.message || 'Logged in successfully!');
        },
        onError: (error: any) => {
          const status = error.response?.status;
          const data = error.response?.data;

          if (status === 403 && data?.requiresVerification) {
            showAlert(
              'Verification Required',
              data.message || 'A verification code has been sent to your email.',
              () =>
                router.push({
                  pathname: '/verify-otp',
                  params: { email: data.email || email },
                })
            );
            return;
          }

          const backendMessage = data?.message || 'Invalid Email or Password.';
          showAlert('Login Failed', backendMessage);
        },
      }
    );
  };

  const isPending = loginMutation.isPending;

  return (
    <View className="w-full mt-4">
      {/* Welcome Header & Support Trigger */}
      <View className="flex-row items-start justify-between mb-6">
        <View className="gap-1 flex-1 pr-2">
          <Text className="text-3xl font-semibold text-black">Welcome Back</Text>
          <Text className="text-lg font-medium text-gray-500">
            We are Excited to See you!
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleNeedHelp}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          className="flex-row items-center gap-1 pt-1.5"
        >
          <Ionicons name="help-circle-outline" size={18} color="#4B5563" />
          <Text className="text-gray-600 font-medium text-xs underline">
            Need Help?
          </Text>
        </TouchableOpacity>
      </View>

      {/* Email Input Field */}
      <View
        className={`flex-row items-center h-14 bg-gray-200 rounded-2xl px-4 gap-3 border-2 ${
          isEmailFocus ? 'border-orange-500 bg-white' : 'border-transparent'
        }`}
      >
        <Ionicons name="at" size={22} color={isEmailFocus ? '#f97316' : 'gray'} />
        <TextInput
          onFocus={() => setIsEmailFocus(true)}
          onBlur={() => setIsEmailFocus(false)}
          placeholderTextColor="gray"
          style={webInputReset}
          className="flex-1 h-full pl-2 pr-1 text-black text-base"
          placeholder="Enter Your Email"
          keyboardType="email-address"
          autoCapitalize="none"
          returnKeyType="next"
          onSubmitEditing={() => passwordInputRef.current?.focus()}
          onChangeText={(value) => (emailRef.current = value)}
          editable={!isPending}
        />
      </View>

      {/* Password Input Field */}
      <View
        className={`flex-row items-center h-14 bg-gray-200 rounded-2xl px-4 gap-3 mt-4 border-2 ${
          isPasswordFocus ? 'border-orange-500 bg-white' : 'border-transparent'
        }`}
      >
        <Ionicons
          name="lock-closed-outline"
          size={22}
          color={isPasswordFocus ? '#f97316' : 'gray'}
        />
        <TextInput
          ref={passwordInputRef}
          onFocus={() => setIsPasswordFocus(true)}
          onBlur={() => setIsPasswordFocus(false)}
          placeholderTextColor="gray"
          style={webInputReset}
          className="flex-1 h-full pl-2 pr-1 text-black text-base"
          placeholder="Enter Your Password"
          autoCapitalize="none"
          returnKeyType="done"
          onSubmitEditing={handleLogin}
          onChangeText={(value) => (passwordRef.current = value)}
          secureTextEntry={!showPassword}
          editable={!isPending}
        />
        <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
          <Ionicons
            name={showPassword ? 'eye-off' : 'eye'}
            size={22}
            color="gray"
          />
        </TouchableOpacity>
      </View>

      {/* Forgot Password Link */}
      <TouchableOpacity
        onPress={() => router.push('/forgot-password')}
        disabled={isPending}
        className="items-end mt-2 self-end"
      >
        <Text className="text-blue-500 text-sm font-medium">
          Forgot Your Password?
        </Text>
      </TouchableOpacity>

      {/* Login Button wired with TanStack Loading States */}
      {isPending ? (
        <ActivityIndicator
          size="large"
          color="rgb(119, 129, 240)"
          className="mt-6"
        />
      ) : (
        <TouchableOpacity
          onPress={handleLogin}
          className="bg-[rgb(119,129,240)] justify-center items-center h-14 rounded-2xl mt-6 shadow-sm"
        >
          <Text className="text-white text-lg font-bold">Login</Text>
        </TouchableOpacity>
      )}

      {/* Redirect Footer */}
      <View className="flex-row justify-center items-center gap-1.5 mt-6">
        <Text className="text-gray-500 text-sm">
          Don't Have an Account?
        </Text>
        <Pressable onPress={() => router.push('/register')} disabled={isPending}>
          <Text className="font-bold text-blue-600 text-sm">Sign Up Here</Text>
        </Pressable>
      </View>

      {/* Legal Footer Links */}
      <Text className="text-center text-xs text-gray-400 mt-5 leading-5 px-2">
        By signing in, you agree to our{' '}
        <Text
          onPress={() => router.push('/terms-and-condition' as any)}
          className="text-gray-600 font-semibold underline"
        >
          Terms & Conditions
        </Text>{' '}
        and{' '}
        <Text
          onPress={() => router.push('/privacy-policy' as any)}
          className="text-gray-600 font-semibold underline"
        >
          Privacy Policy
        </Text>
        .
      </Text>
    </View>
  );
};

export default Login;




// import { Text, View, TextInput, TouchableOpacity, Pressable, ActivityIndicator, Alert, Platform } from 'react-native'
// import React, { useState, useRef } from 'react'
// import { Ionicons } from '@expo/vector-icons'
// import { useRouter } from 'expo-router'
// import { useAuth } from '../contexts/authContext' 

// const Login = () => {
//   const [isEmailFocus, setIsEmailFocus] = useState(false)
//   const [isPasswordFocus, setIsPasswordFocus] = useState(false)
//   const [showPassword, setShowPassword] = useState(false)
  
//   const router = useRouter()
//   const { loginMutation } = useAuth()

//   const emailRef = useRef("")
//   const passwordRef = useRef("")

//   const webInputReset = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : undefined

//   const handleLogin = () => {
//     const email = emailRef.current.trim()
//     const password = passwordRef.current

//     if (!email || !password) {
//       Alert.alert("Input Required", "Please fill in both email and password fields.")
//       return
//     }

//     loginMutation.mutate(
//       { email, password },
//       {
//         onSuccess: (data) => {
//           Alert.alert("Welcome!", data.message || "Logged in successfully!");
//         },
//         onError: (error: any) => {
//           const status = error.response?.status;
//           const data = error.response?.data;

//           if (status === 403 && data?.requiresVerification) {
//             Alert.alert(
//               "Verification Required",
//               data.message || "A verification code has been sent to your email."
//             );
//             router.push({
//               pathname: "/verify-otp", 
//               params: { email: data.email || email },
//             });
//             return;
//           }

//           const backendMessage = data?.message || "Invalid Email or Password.";
//           Alert.alert("Login Failed", backendMessage);
//         },
//       }
//     );
//   }

//   return (
//     <View className="w-full mt-4">
      
//       {/* Welcome Header */}
//       <View className="gap-1 mb-6">
//         <Text className="text-3xl font-semibold text-black">
//           Welcome Back
//         </Text>
//         <Text className="text-lg font-medium text-gray-500">
//           We are Excited to See you !
//         </Text>
//       </View>

//       {/* Email Input Field */}
//       <View 
//         className={`flex-row items-center h-14 bg-gray-200 rounded-2xl px-4 gap-3 border-2 ${
//           isEmailFocus ? 'border-orange-500 bg-white' : 'border-transparent'
//         }`}
//       >
//         <Ionicons name='at' size={22} color={isEmailFocus ? '#f97316' : 'gray'} />
//         <TextInput
//           onFocus={() => setIsEmailFocus(true)}
//           onBlur={() => setIsEmailFocus(false)}
//           placeholderTextColor={'gray'}
//           style={webInputReset}
//           className="flex-1 h-full pl-2 pr-1 text-black text-base"
//           placeholder='Enter Your Email'
//           keyboardType='email-address'
//           autoCapitalize="none"
//           onChangeText={(value) => emailRef.current = value}
//         />
//       </View>

//       {/* Password Input Field */}
//       <View 
//         className={`flex-row items-center h-14 bg-gray-200 rounded-2xl px-4 gap-3 mt-4 border-2 ${
//           isPasswordFocus ? 'border-orange-500 bg-white' : 'border-transparent'
//         }`}
//       >
//         <Ionicons name='lock-closed-outline' size={22} color={isPasswordFocus ? '#f97316' : 'gray'} />
//         <TextInput
//           onFocus={() => setIsPasswordFocus(true)}
//           onBlur={() => setIsPasswordFocus(false)}
//           placeholderTextColor={'gray'}
//           style={webInputReset}
//           className="flex-1 h-full pl-2 pr-1 text-black text-base"
//           placeholder='Enter Your Password'
//           autoCapitalize="none"
//           onChangeText={(value) => passwordRef.current = value}
//           secureTextEntry={!showPassword}
//         />
//         <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
//           <Ionicons
//             name={showPassword ? "eye-off" : "eye"}
//             size={22}
//             color='gray'
//           />
//         </TouchableOpacity>
//       </View>

//       {/* Forgot Password Link */}
//       <TouchableOpacity
//         onPress={() => router.push("/forgot-password")} 
//         className="align-end items-end mt-2 self-end"
//       >
//         <Text className="text-blue-500 text-sm font-medium">Forgot Your Password?</Text>
//       </TouchableOpacity>

//       {/* Login Button wired with TanStack Loading States */}
//       {loginMutation.isPending ? (
//         <ActivityIndicator size={'large'} color="rgb(119, 129, 240)" className="mt-6" />
//       ) : (
//         <TouchableOpacity 
//           onPress={handleLogin} 
//           className="bg-[rgb(119,129,240)] justify-center items-center h-14 rounded-2xl mt-6 shadow-sm"
//         >
//           <Text className="color-white text-lg font-bold">Login</Text>
//         </TouchableOpacity>
//       )}

//       {/* Redirect Footer */}
//       <View className="flex-row justify-center items-center gap-1.5 mt-6">
//         <Text className="text-gray-500 text-sm">
//           You Don't Have an Account?
//         </Text>
//         <Pressable onPress={() => router.push('/register')}>
//           <Text className="font-bold text-blue-600 text-sm">
//             Sign Up Here
//           </Text>
//         </Pressable>
//       </View>
      
//     </View>
//   )
// }

// export default Login
