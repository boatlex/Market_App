import React, { useState } from 'react';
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
  Image,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import SafeScreen from '../../components/SafeScreen';
import SupportButton from '../../components/auth/SupportButton';
import { useAuth } from '../../contexts/authContext';

const ForgotPasswordScreen = () => {
  const router = useRouter();
  const [email, setEmail] = useState('');

  const { forgotPasswordMutation } = useAuth();

  const webInputReset =
    Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : undefined;

  const showAlert = (title: string, message: string, onOk?: () => void) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}\n\n${message}`);
      onOk?.();
    } else {
      Alert.alert(title, message, [{ text: 'OK', onPress: onOk }]);
    }
  };

  const handleResetRequest = () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      showAlert('Error', 'Please enter your email address.');
      return;
    }

    Keyboard.dismiss();

    forgotPasswordMutation.mutate(cleanEmail, {
      onSuccess: (data) => {
        showAlert(
          'Email Sent',
          data.message || 'A password reset link has been successfully sent to your inbox.',
          () => router.replace('/')
        );
      },
      onError: (error: any) => {
        const backendMessage =
          error.response?.data?.message || 'Failed to dispatch reset link. Please try again.';
        showAlert('Request Failed', backendMessage);
      },
    });
  };

  const isPending = forgotPasswordMutation.isPending;

  return (
    <SafeScreen>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        enabled={Platform.OS !== 'web'}
        className="flex-1 bg-white"
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: 32 }}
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
                  title="Need Help Resetting Your Password?"
                  description="Contact our support team if you cannot access your email or reset your password."
                  message={() => {
                    const cleanEmail = email.trim().toLowerCase();
                    return `Hello, I need help resetting my password${cleanEmail ? ` for ${cleanEmail}` : ''}.`;
                  }}
                  emailSubject="Password Reset Help"
                  disabled={isPending}
                />
              </View>

              {/* Logo Container */}
              <View className="items-center justify-center mb-8">
                <View className="bg-red-400/30 rounded-full justify-center items-center size-24 self-center">
                  <Image
                    source={require('../../assets/images/Didwa_Logo.png')}
                    resizeMode="contain"
                    style={{ width: 56, height: 56 }}
                    className="size-14"
                  />
                </View>
              </View>

              <Text className="text-3xl font-bold text-slate-800 mb-2">
                Forgot Password
              </Text>

              <Text className="text-base text-slate-500 mb-8 leading-6">
                Enter your email address and we'll send you a link to reset your password.
              </Text>

              <TextInput
                style={webInputReset}
                className="h-12 border border-slate-200 rounded-lg px-4 text-base mb-5 bg-slate-50 text-slate-800 focus:border-blue-500"
                placeholder="Email Address"
                placeholderTextColor="#94a3b8"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
                returnKeyType="done"
                onSubmitEditing={handleResetRequest}
                editable={!isPending}
              />

              <TouchableOpacity
                className={`h-12 rounded-lg justify-center items-center mb-5 ${
                  isPending ? 'bg-blue-300' : 'bg-blue-600 active:bg-blue-700'
                }`}
                onPress={handleResetRequest}
                disabled={isPending}
              >
                {isPending ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="text-white text-base font-semibold">
                    Send Reset Link
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity onPress={() => router.replace('/')} disabled={isPending}>
                <Text className="text-blue-600 text-center text-sm font-medium">
                  Back to Login
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeScreen>
  );
};

export default ForgotPasswordScreen;
