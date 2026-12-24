import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useChangePassword } from '../../hooks/useChangePassword';
import { useAuth } from '../../contexts/authContext';
import { connectSocket } from '../../sockets/sockets';

interface ChangePasswordFormCardProps {
  onInputFocus?: () => void;
}

const showNotice = (title: string, message: string) => {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
};

export default function ChangePasswordFormCard({
  onInputFocus,
}: ChangePasswordFormCardProps) {
  const {
    changePasswordAsync,
    isChangingPassword,
    changePasswordError,
    resetChangePasswordState,
  } = useChangePassword();

  const { user, updateUser } = useAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);

  const webInputReset =
    Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : undefined;

  const handleUpdatePassword = async () => {
    resetChangePasswordState();

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      showNotice('Missing Fields', 'Please fill in all password fields.');
      return;
    }

    const strictPasswordRegex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[\W_]).{8,}$/;
    if (!strictPasswordRegex.test(newPassword)) {
      showNotice(
        'Weak Password',
        'Password must be at least 8 characters and include letters, numbers, and a special character.'
      );
      return;
    }

    if (newPassword !== confirmNewPassword) {
      showNotice('Mismatch', 'New passwords do not match.');
      return;
    }

    try {
      const res = await changePasswordAsync({
        currentPassword,
        newPassword,
        confirmNewPassword,
      });

    
          if (res?.token) {
        await AsyncStorage.setItem('manual_token', res.token);
        await connectSocket();
      }


      if (user) {
        await updateUser({ tokenVersion: (user.tokenVersion || 0) + 1 });
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      showNotice('Success', res.message || 'Password changed successfully!');
    } catch (error: any) {
      showNotice(
        'Password Error',
        error?.response?.data?.message || 'Could not change your password.'
      );
    }
  };

  return (
    <View className="bg-white mx-4 rounded-3xl p-5 shadow-sm mb-6">
      <View className="flex-row justify-between items-center mb-4">
        <Text className="text-xs font-bold uppercase tracking-wider text-gray-400">
          Change Password
        </Text>
        <TouchableOpacity
          onPress={() => setShowPasswords((prev) => !prev)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons
            name={showPasswords ? 'eye-off-outline' : 'eye-outline'}
            size={20}
            color="#6B7280"
          />
        </TouchableOpacity>
      </View>

      {changePasswordError && (
        <View className="bg-red-50 border border-red-200 rounded-xl p-3 mb-3.5">
          <Text className="text-xs text-red-600 font-medium">
            {changePasswordError}
          </Text>
        </View>
      )}

      <Text className="text-xs font-semibold text-gray-600 mb-1">
        Current Password
      </Text>
      <TextInput
        style={webInputReset}
        value={currentPassword}
        onChangeText={setCurrentPassword}
        onFocus={onInputFocus}
        secureTextEntry={!showPasswords}
        autoCapitalize="none"
        placeholder="Enter current password"
        editable={!isChangingPassword}
        className="border border-gray-200 rounded-xl px-3.5 py-3 text-sm text-gray-900 mb-3.5"
      />

      <Text className="text-xs font-semibold text-gray-600 mb-1">
        New Password
      </Text>
      <TextInput
        style={webInputReset}
        value={newPassword}
        onChangeText={setNewPassword}
        onFocus={onInputFocus}
        secureTextEntry={!showPasswords}
        autoCapitalize="none"
        placeholder="Min 8 chars, letters, numbers & symbol"
        editable={!isChangingPassword}
        className="border border-gray-200 rounded-xl px-3.5 py-3 text-sm text-gray-900 mb-3.5"
      />

      <Text className="text-xs font-semibold text-gray-600 mb-1">
        Confirm New Password
      </Text>
      <TextInput
        style={webInputReset}
        value={confirmNewPassword}
        onChangeText={setConfirmNewPassword}
        onFocus={onInputFocus}
        secureTextEntry={!showPasswords}
        autoCapitalize="none"
        placeholder="Re-enter new password"
        editable={!isChangingPassword}
        className="border border-gray-200 rounded-xl px-3.5 py-3 text-sm text-gray-900 mb-5"
      />

      <TouchableOpacity
        onPress={handleUpdatePassword}
        disabled={isChangingPassword}
        activeOpacity={0.8}
        className={`py-3.5 rounded-xl items-center ${
          isChangingPassword ? 'bg-blue-400' : 'bg-blue-600'
        }`}
      >
        {isChangingPassword ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text className="text-white font-bold text-sm">Update Password</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}
