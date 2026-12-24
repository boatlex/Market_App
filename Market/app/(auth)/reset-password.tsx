import React, { useState, useRef } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import SafeScreen from '../../components/SafeScreen';
import SupportButton from '../../components/auth/SupportButton';
import { useAuth } from '../../contexts/authContext';

const ResetPasswordScreen = () => {
  const router = useRouter();
  const { token } = useLocalSearchParams<{ token?: string | string[] }>();
  const resolvedToken = Array.isArray(token) ? token[0] : token;

  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const confirmPasswordInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const { resetPasswordMutation } = useAuth();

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

  const handleResetPassword = () => {
    if (!newPassword || !confirmNewPassword) {
      showAlert('Error', 'Please fill out all fields.');
      return;
    }

    const isStrongPassword = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[\W_]).{8,}$/.test(newPassword);
    if (!isStrongPassword) {
      showAlert(
        'Weak Password',
        'Password must be at least 8 characters long and include letters, at least 1 number, and 1 special character.'
      );
      return;
    }


    if (newPassword !== confirmNewPassword) {
      showAlert('Error', 'Passwords do not match.');
      return;
    }

    if (!resolvedToken) {
      showAlert('Error', 'Invalid or missing recovery token. Please request another link.');
      return;
    }

    Keyboard.dismiss();

    resetPasswordMutation.mutate(
      {
        token: resolvedToken,
        newPassword,
        confirmNewPassword,
      },
      {
        onSuccess: (data) => {
          showAlert(
            'Success',
            data.message || 'Your password has been successfully reset!',
            () => router.replace('/(tabs)')
          );
        },
        onError: (error: any) => {
          const backendMessage =
            error.response?.data?.message || 'Password reset failed. Please try again.';
          showAlert('Reset Failed', backendMessage);
        },
      }
    );
  };

  const isPending = resetPasswordMutation.isPending;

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
                  description="Contact our support team if your reset link expired or is not working."
                  message="Hello, I need help completing my password reset on the app."
                  emailSubject="Password Reset Assistance"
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
                Reset Password
              </Text>

              <Text className="text-base text-slate-500 mb-8 leading-6">
                Please enter and confirm your new security password below.
              </Text>

              {/* New Password Input + Helper Caption */}
              <View className="mb-4">
                <View className="flex-row items-center h-12 border border-slate-200 rounded-lg px-4 bg-slate-50 focus-within:border-blue-500">
                  <TextInput
                    style={webInputReset}
                    className="flex-1 text-base text-slate-800"
                    placeholder="New Password"
                    placeholderTextColor="#94a3b8"
                    secureTextEntry={!showNewPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    returnKeyType="next"
                    onSubmitEditing={() => confirmPasswordInputRef.current?.focus()}
                    editable={!isPending}
                  />
                  <TouchableOpacity onPress={() => setShowNewPassword((prev) => !prev)}>
                    <Ionicons
                      name={showNewPassword ? 'eye-off' : 'eye'}
                      size={20}
                      color="#64748b"
                    />
                  </TouchableOpacity>
                </View>
                <Text className="text-xs text-slate-500 mt-1.5 px-1">
                  Min. 8 characters with at least 1 number and 1 special character.
                </Text>
              </View>

              {/* Confirm New Password Input */}
              <View className="flex-row items-center h-12 border border-slate-200 rounded-lg px-4 mb-6 bg-slate-50 focus-within:border-blue-500">
                <TextInput
                  ref={confirmPasswordInputRef}
                  style={webInputReset}
                  className="flex-1 text-base text-slate-800"
                  placeholder="Confirm New Password"
                  placeholderTextColor="#94a3b8"
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={confirmNewPassword}
                  onChangeText={setConfirmNewPassword}
                  returnKeyType="done"
                  onSubmitEditing={handleResetPassword}
                  editable={!isPending}
                />
                <TouchableOpacity onPress={() => setShowConfirmPassword((prev) => !prev)}>
                  <Ionicons
                    name={showConfirmPassword ? 'eye-off' : 'eye'}
                    size={20}
                    color="#64748b"
                  />
                </TouchableOpacity>
              </View>

              {/* Action Button */}
              <TouchableOpacity
                className={`h-12 rounded-lg justify-center items-center mb-5 ${isPending ? 'bg-blue-300' : 'bg-blue-600 active:bg-blue-700'
                  }`}
                onPress={handleResetPassword}
                disabled={isPending}
              >
                {isPending ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="text-white text-base font-semibold">
                    Update Password
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity onPress={() => router.replace('/')} disabled={isPending}>
                <Text className="text-blue-600 text-center text-sm font-medium">
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeScreen>
  );
};

export default ResetPasswordScreen;
