import React from 'react';
import { Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { openSupportOptions } from '../../lib/utils';

interface SupportButtonProps {
    label?: string;
    title?: string;
    description?: string;
    message: string | (() => string);
    emailSubject: string;
    textSize?: 'xs' | 'sm';
    containerClassName?: string;
    disabled?: boolean;
}

const SupportButton = ({
    label = 'Need Help?',
    title,
    description,
    message,
    emailSubject,
    textSize = 'xs',
    containerClassName = '',
    disabled = false,
}: SupportButtonProps) => {

    const handlePress = () => {
        const resolvedMessage = typeof message === 'function' ? message() : message;
        openSupportOptions({
            title,
            description,
            message: resolvedMessage,
            emailSubject,
        });
    };

    return (
        <TouchableOpacity
            onPress={handlePress}
            disabled={disabled}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            className={`flex-row items-center gap-1 ${disabled ? 'opacity-50' : ''} ${containerClassName}`}
        >
            <Ionicons name="help-circle-outline" size={18} color="#4B5563" />
            <Text
                className={`text-gray-600 font-medium underline ${textSize === 'sm' ? 'text-sm' : 'text-xs'
                    }`}
            >
                {label}
            </Text>
        </TouchableOpacity>
    );
};

export default SupportButton;
