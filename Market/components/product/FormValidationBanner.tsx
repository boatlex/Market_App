import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface FormValidationBannerProps {
    errors: string[];
    title?: string;
    onDismiss?: () => void;
}

export const FormValidationBanner: React.FC<FormValidationBannerProps> = ({
    errors,
    title = 'Please complete the required fields:',
    onDismiss,
}) => {
    if (!errors || errors.length === 0) return null;

    return (
        <View className="p-3.5 bg-red-50 border border-red-200 rounded-xl my-2">
            <View className="flex-row items-center justify-between mb-1.5">
                <View className="flex-row items-center flex-1">
                    <Ionicons name="alert-circle" size={18} color="#DC2626" />
                    <Text className="text-red-800 font-bold text-sm ml-1.5">
                        {title}
                    </Text>
                </View>

                {onDismiss && (
                    <TouchableOpacity
                        onPress={onDismiss}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                        <Ionicons name="close" size={16} color="#991B1B" />
                    </TouchableOpacity>
                )}
            </View>

            <View className="space-y-1 pl-1">
                {errors.map((err, index) => (
                    <View key={index} className="flex-row items-start">
                        <Text className="text-red-600 text-xs mr-1.5">•</Text>
                        <Text className="text-red-700 text-xs flex-1 leading-4">
                            {err}
                        </Text>
                    </View>
                ))}
            </View>
        </View>
    );
};
