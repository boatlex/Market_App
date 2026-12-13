import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, Alert, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useFocusEffect, useRouter } from 'expo-router';
import SafeScreen from '../../components/SafeScreen';
import CreateProductForm from '../../components/CreateProductForm';
import { useAuth } from '../../contexts/authContext';
import useNotifications from '../../hooks/useNotifications';
import ProfileMenuDrawer from '../../components/profile/ProfileMenuDrawer';
import { WebCameraModal } from '../../components/common/WebCameraModal';

const SellScreen = () => {
    const params = useLocalSearchParams();
    const router = useRouter();
    const { user } = useAuth();
    const { unreadCount } = useNotifications();

    const isAdmin = user?.role === 'admin';

    const [showModal, setShowModal] = useState(true);
    const [editingProduct, setEditingProduct] = useState<any | null>(null);
    const [images, setImages] = useState<any[]>([]);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isWebCameraOpen, setIsWebCameraOpen] = useState(false);

    const showAlert = (title: string, message: string) => {
        if (Platform.OS === 'web') {
            window.alert(`${title}\n\n${message}`);
        } else {
            Alert.alert(title, message);
        }
    };

    // Ensure the form is always visible whenever the user navigates to this screen
    useFocusEffect(
        useCallback(() => {
            setShowModal(true);
        }, [])
    );

    useEffect(() => {
        if (params?.productData) {
            try {
                const parsedProduct = JSON.parse(params.productData as string);
                setEditingProduct(parsedProduct);
                setShowModal(true);
            } catch (error) {
                console.error("Failed to parse product parameters:", error);
            }
        } else {
            setEditingProduct(null);
            setShowModal(true);
        }
    }, [params?.productData]);

    const handleBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/(tabs)');
        }
    };

    const takePhoto = async () => {
        const remainingSlots = 3 - images.length;
        if (remainingSlots <= 0) {
            showAlert("Limit Reached", "You can only upload a maximum of 3 images.");
            return;
        }

        // Open live webcam modal on laptop/desktop browsers
        if (Platform.OS === 'web') {
            setIsWebCameraOpen(true);
            return;
        }

        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
            showAlert("Permission Denied", "We need camera permissions to snap a picture of your product.");
            return;
        }

        const result = await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            quality: 0.8,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
            const asset = result.assets[0];
            const capturedImage = {
                uri: asset.uri,
                type: asset.mimeType || 'image/jpeg',
                name: asset.fileName || `cam_${Date.now()}.jpg`,
                file: (asset as any).file,
            };
            setImages(prev => [...prev, capturedImage]);
        }
    };

    const pickImages = async () => {
        const remainingSlots = 3 - images.length;
        if (remainingSlots <= 0) {
            showAlert("Limit Reached", "You can only upload a maximum of 3 images.");
            return;
        }

        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            showAlert("Permission Denied", "We need camera roll permissions to upload product media.");
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsMultipleSelection: true,
            selectionLimit: remainingSlots,
            quality: 0.8,
        });

        if (!result.canceled) {
            const selectedImages = result.assets.map((asset, idx) => ({
                uri: asset.uri,
                type: asset.mimeType || 'image/jpeg',
                name: asset.fileName || `img_${Date.now()}_${idx}.jpg`,
                file: (asset as any).file, 
            }));

            setImages(prev => [...prev, ...selectedImages]);
        }
    };

    const removeImage = (indexToRemove: number) => {
        setImages(prev => prev.filter((_, index) => index !== indexToRemove));
    };

    return (
        <SafeScreen>
            <View
                className="flex-1 bg-gray-50 overflow-hidden"
                style={Platform.OS === 'web' ? { height: '100vh' as any } : undefined}
            >
                {/* Sticky Top Header Bar */}
                <View className="px-5 pt-12 pb-4 bg-white border-b border-gray-100 flex-row items-center justify-between">
                    <View className="flex-row items-center flex-1 pr-3">
                        <TouchableOpacity
                            onPress={handleBack}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            className="mr-3 p-1"
                        >
                            <Ionicons name="arrow-back" size={24} color="#111827" />
                        </TouchableOpacity>
                        <Text className="text-xl font-bold text-gray-900" numberOfLines={1}>
                            {editingProduct ? 'Edit Product' : 'Sell an Item'}
                        </Text>
                    </View>

                    <TouchableOpacity
                        onPress={() => setIsMenuOpen(true)}
                        activeOpacity={0.75}
                        style={{ width: 42, height: 42 }}
                        className="bg-gray-900 rounded-xl items-center justify-center relative"
                    >
                        <Ionicons name="menu" size={24} color="#FFFFFF" />
                        {unreadCount > 0 && (
                            <View className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-red-500 border border-white" />
                        )}
                    </TouchableOpacity>
                </View>

                <CreateProductForm
                    showModal={showModal}
                    setShowModal={setShowModal}
                    editingProduct={editingProduct}
                    setEditingProduct={setEditingProduct}
                    images={images}
                    setImages={setImages}
                    pickImages={pickImages}
                    takePhoto={takePhoto}
                    removeImage={removeImage}
                />

                <ProfileMenuDrawer
                    visible={isMenuOpen}
                    onClose={() => setIsMenuOpen(false)}
                    isAdmin={isAdmin}
                    unreadCount={unreadCount}
                />

                <WebCameraModal
                    visible={isWebCameraOpen}
                    onClose={() => setIsWebCameraOpen(false)}
                    onCapture={(capturedImage) => setImages(prev => [...prev, capturedImage])}
                />
            </View>
        </SafeScreen>
    );
};

export default SellScreen;



// import React, { useState, useEffect, useCallback } from 'react';
// import { View, Text, TouchableOpacity, Alert, Platform } from 'react-native';
// import { Ionicons } from '@expo/vector-icons';
// import * as ImagePicker from 'expo-image-picker';
// import { useLocalSearchParams, useFocusEffect, useRouter } from 'expo-router';
// import SafeScreen from '../../components/SafeScreen';
// import CreateProductForm from '../../components/CreateProductForm';
// import { useAuth } from '../../contexts/authContext';
// import useNotifications from '../../hooks/useNotifications';
// import ProfileMenuDrawer from '../../components/profile/ProfileMenuDrawer';
// const [isWebCameraOpen, setIsWebCameraOpen] = useState(false);

// const SellScreen = () => {
//     const params = useLocalSearchParams();
//     const router = useRouter();
//     const { user } = useAuth();
//     const { unreadCount } = useNotifications();

//     const isAdmin = user?.role === 'admin';

//     const [showModal, setShowModal] = useState(true);
//     const [editingProduct, setEditingProduct] = useState<any | null>(null);
//     const [images, setImages] = useState<any[]>([]);
//     const [isMenuOpen, setIsMenuOpen] = useState(false);

//     // Ensure the form is always visible whenever the user navigates to this screen
//     useFocusEffect(
//         useCallback(() => {
//             setShowModal(true);
//         }, [])
//     );

//     useEffect(() => {
//         if (params?.productData) {
//             try {
//                 const parsedProduct = JSON.parse(params.productData as string);
//                 setEditingProduct(parsedProduct);
//                 setShowModal(true);
//             } catch (error) {
//                 console.error("Failed to parse product parameters:", error);
//             }
//         } else {
//             setEditingProduct(null);
//             setShowModal(true);
//         }
//     }, [params?.productData]);

//     const handleBack = () => {
//         if (router.canGoBack()) {
//             router.back();
//         } else {
//             router.replace('/(tabs)');
//         }
//     };

//     const takePhoto = async () => {
//         const remainingSlots = 3 - images.length;
//         if (remainingSlots <= 0) {
//             Alert.alert("Limit Reached", "You can only upload a maximum of 3 images.");
//             return;
//         }

//         const { status } = await ImagePicker.requestCameraPermissionsAsync();
//         if (status !== 'granted') {
//             Alert.alert("Permission Denied", "We need camera permissions to snap a picture of your product.");
//             return;
//         }

//         const result = await ImagePicker.launchCameraAsync({
//             mediaTypes: ['images'],
//             quality: 0.8,
//         });

//         if (!result.canceled && result.assets && result.assets.length > 0) {
//             const asset = result.assets[0];
//             const capturedImage = {
//                 uri: asset.uri,
//                 type: asset.mimeType || 'image/jpeg',
//                 name: asset.fileName || `cam_${Date.now()}.jpg`
//             };
//             setImages(prev => [...prev, capturedImage]);
//         }
//     };

//     const pickImages = async () => {
//         const remainingSlots = 3 - images.length;
//         if (remainingSlots <= 0) {
//             Alert.alert("Limit Reached", "You can only upload a maximum of 3 images.");
//             return;
//         }

//         const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
//         if (status !== 'granted') {
//             Alert.alert("Permission Denied", "We need camera roll permissions to upload product media.");
//             return;
//         }

//         const result = await ImagePicker.launchImageLibraryAsync({
//             mediaTypes: ['images'],
//             allowsMultipleSelection: true,
//             selectionLimit: remainingSlots,
//             quality: 0.8,
//         });

//         if (!result.canceled) {
//             const selectedImages = result.assets.map(asset => ({
//                 uri: asset.uri,
//                 type: asset.mimeType || 'image/jpeg',
//                 name: asset.fileName || `img_${Date.now()}.jpg`
//             }));

//             setImages(prev => [...prev, ...selectedImages])
//         }
//     };

//     const removeImage = (indexToRemove: number) => {
//         setImages(prev => prev.filter((_, index) => index !== indexToRemove));
//     };

//     return (
//         <SafeScreen>
//             <View
//                 className="flex-1 bg-gray-50 overflow-hidden"
//                 style={Platform.OS === 'web' ? { height: '100vh' as any } : undefined}
//             >
//                 {/* Sticky Top Header Bar */}
//                 <View className="px-5 pt-12 pb-4 bg-white border-b border-gray-100 flex-row items-center justify-between">
//                     <View className="flex-row items-center flex-1 pr-3">
//                         <TouchableOpacity
//                             onPress={handleBack}
//                             hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
//                             className="mr-3 p-1"
//                         >
//                             <Ionicons name="arrow-back" size={24} color="#111827" />
//                         </TouchableOpacity>
//                         <Text className="text-xl font-bold text-gray-900" numberOfLines={1}>
//                             {editingProduct ? 'Edit Product' : 'Sell an Item'}
//                         </Text>
//                     </View>

//                     <TouchableOpacity
//                         onPress={() => setIsMenuOpen(true)}
//                         activeOpacity={0.75}
//                         style={{ width: 42, height: 42 }}
//                         className="bg-gray-900 rounded-xl items-center justify-center relative"
//                     >
//                         <Ionicons name="menu" size={24} color="#FFFFFF" />
//                         {unreadCount > 0 && (
//                             <View className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-red-500 border border-white" />
//                         )}
//                     </TouchableOpacity>
//                 </View>

//                 <CreateProductForm
//                     showModal={showModal}
//                     setShowModal={setShowModal}
//                     editingProduct={editingProduct}
//                     setEditingProduct={setEditingProduct}
//                     images={images}
//                     setImages={setImages}
//                     pickImages={pickImages}
//                     takePhoto={takePhoto}
//                     removeImage={removeImage}
//                 />

//                 <ProfileMenuDrawer
//                     visible={isMenuOpen}
//                     onClose={() => setIsMenuOpen(false)}
//                     isAdmin={isAdmin}
//                     unreadCount={unreadCount}
//                 />
//             </View>
//         </SafeScreen>
//     );
// };

// export default SellScreen;
