import React from 'react';
import { Modal, View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, WebViewNavigation } from 'react-native-webview';
import SafeScreen from '../SafeScreen';

interface PaystackCheckoutModalProps {
    checkoutUrl: string | null;
    onSuccessRedirect: () => void;
    onClose: () => void;
}

export const PaystackCheckoutModal: React.FC<PaystackCheckoutModalProps> = ({
    checkoutUrl,
    onSuccessRedirect,
    onClose,
}) => {
    const insets = useSafeAreaInsets();

    const handleNavigationChange = (navState: WebViewNavigation) => {
        const { url, title } = navState;

        if (
            title?.toLowerCase().includes('close this window') ||
            url?.includes('standard.paystack.co/close') ||
            url?.includes('trxref=') ||
            url?.includes('reference=')
        ) {
            onSuccessRedirect();
        }
    };

    return (
        <Modal
            visible={Boolean(checkoutUrl)}
            animationType="slide"
            onRequestClose={onClose}
            presentationStyle="overFullScreen"
        >
            <SafeScreen>
                <View className="flex-1" style={{ paddingBottom: insets.bottom }}>
                    <View className="flex-row items-center justify-between border-b border-gray-200 bg-white px-4 py-3">
                        <Text className="text-base font-semibold text-gray-900">Complete Payment</Text>
                        <TouchableOpacity onPress={onClose} className="rounded-lg bg-gray-100 px-3 py-1.5">
                            <Text className="text-sm font-medium text-gray-700">Cancel</Text>
                        </TouchableOpacity>
                    </View>

                    {checkoutUrl && (
                        <WebView
                            source={{ uri: checkoutUrl }}
                            onNavigationStateChange={handleNavigationChange}
                            injectedJavaScript={`
                                window.close = function() {
                                    window.ReactNativeWebView.postMessage('PAYSTACK_CLOSE');
                                };
                                true;
                            `}
                            onMessage={(event) => {
                                if (event.nativeEvent.data === 'PAYSTACK_CLOSE') {
                                    onSuccessRedirect();
                                }
                            }}
                            startInLoadingState
                            renderLoading={() => (
                                <View className="absolute inset-0 items-center justify-center bg-white">
                                    <ActivityIndicator size="large" color="#0BA4DB" />
                                </View>
                            )}
                        />
                    )}
                </View>
            </SafeScreen>
        </Modal>
    );
};
