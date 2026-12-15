import React, { useState, useEffect } from 'react';
import { Alert, View, Platform, TouchableOpacity } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import SafeScreen from '../../components/SafeScreen';
import Header from '../../components/Header';
import CreateServiceForm from '../../components/createService/CreateServiceForm';
import ProfileMenuDrawer from '../../components/profile/ProfileMenuDrawer';
import { WebCameraModal } from '../../components/common/WebCameraModal';
import { useAuth } from '../../contexts/authContext';
import useNotifications from '../../hooks/useNotifications';

export interface SelectedFileMeta {
    uri: string;
    type: string;
    name: string;
    isRemote: boolean;
    file?: File | Blob;
}

const PostServiceScreen = () => {
    const params = useLocalSearchParams();
    const { user } = useAuth();
    const { unreadCount } = useNotifications();
    const isAdmin = user?.role === 'admin';

    const [showModal, setShowModal] = useState(true);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isWebCameraOpen, setIsWebCameraOpen] = useState(false);
    const [editingService, setEditingService] = useState<any | null>(null);
    const [portfolioImages, setPortfolioImages] = useState<SelectedFileMeta[]>([]);

    const showAlert = (title: string, message: string) => {
        if (Platform.OS === 'web') {
            window.alert(`${title}\n\n${message}`);
        } else {
            Alert.alert(title, message);
        }
    };

    useEffect(() => {
        if (params?.serviceProviderData) {
            try {
                const parsedService = JSON.parse(params.serviceProviderData as string);
                setEditingService(parsedService);
                setShowModal(true);

                // If profile already contains remote images on Cloudinary, seed them into the array
                if (parsedService.portfolioImages && parsedService.portfolioImages.length > 0) {
                    const mappedRemoteImages = parsedService.portfolioImages.map(
                        (url: string, index: number) => ({
                            uri: url,
                            type: 'image/jpeg',
                            name: `portfolio_remote_${index}.jpg`,
                            isRemote: true,
                        })
                    );
                    setPortfolioImages(mappedRemoteImages);
                } else {
                    setPortfolioImages([]);
                }
            } catch (error) {
                console.error('Failed to parse service entity parameters:', error);
            }
        } else {
            setEditingService(null);
            setPortfolioImages([]);
            setShowModal(true);
        }
    }, [params?.serviceProviderData]);

    const takePhoto = async () => {
        if (portfolioImages.length >= 5) {
            showAlert(
                'Limit Reached',
                'You can upload a maximum of 5 portfolio pictures for your business.'
            );
            return;
        }

        if (Platform.OS === 'web') {
            setIsWebCameraOpen(true);
            return;
        }

        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
            showAlert('Permission Denied', 'We need camera permissions to capture work samples.');
            return;
        }

        const result = await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            quality: 0.8,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
            const asset = result.assets[0];
            const capturedImage: SelectedFileMeta = {
                uri: asset.uri,
                type: asset.mimeType || 'image/jpeg',
                name: asset.fileName || `portfolio_cam_${Date.now()}.jpg`,
                file: (asset as any).file,
                isRemote: false,
            };
            setPortfolioImages((prev) => [...prev, capturedImage].slice(0, 5));
        }
    };

    const pickImages = async () => {
        if (portfolioImages.length >= 5) {
            showAlert(
                'Limit Reached',
                'You can upload a maximum of 5 portfolio pictures for your business.'
            );
            return;
        }

        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            showAlert('Permission Denied', 'We need gallery permissions to upload work samples.');
            return;
        }

        const remainingSlots = 5 - portfolioImages.length;

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsMultipleSelection: true,
            selectionLimit: remainingSlots,
            quality: 0.8,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
            const mappedAssets: SelectedFileMeta[] = result.assets.map((asset, idx) => ({
                uri: asset.uri,
                type: asset.mimeType || 'image/jpeg',
                name: asset.fileName || `portfolio_img_${Date.now()}_${idx}.jpg`,
                file: (asset as any).file,
                isRemote: false,
            }));

            setPortfolioImages((prev) => [...prev, ...mappedAssets].slice(0, 5));
        }
    };

    const removePortfolioImage = (indexToRemove: number) => {
        setPortfolioImages((prev) => prev.filter((_, index) => index !== indexToRemove));
    };

    return (
        <SafeScreen>
            <View
                className="flex-1 bg-white overflow-hidden"
                style={Platform.OS === 'web' ? { height: '100vh' as any } : undefined}
            >
                {/* Header with Menu Drawer Trigger */}
                <View className="flex-row  w-full md:pt-5 items-center justify-between md:px-8 pr-4 border-b bg-white">
                    <View>
                        <Header title={editingService ? 'Edit Trade Profile' : 'Register Business'} />
                    </View>

                    <TouchableOpacity
                        onPress={() => setIsMenuOpen(true)}
                        className="w-9 h-9 rounded-full bg-gray-900 items-center justify-center relative"
                    >
                        <Ionicons name="menu-outline" size={20} color="#111827" />
                        {unreadCount > 0 && (
                            <View className="w-2.5 h-2.5 rounded-full bg-red-500 absolute top-1.5 right-1.5" />
                        )}
                    </TouchableOpacity>
                </View>

                <CreateServiceForm
                    showModal={showModal}
                    setShowModal={setShowModal}
                    editingService={editingService}
                    setEditingService={setEditingService}
                    portfolioImages={portfolioImages}
                    setPortfolioImages={setPortfolioImages}
                    pickImages={pickImages}
                    takePhoto={takePhoto}
                    removePortfolioImage={removePortfolioImage}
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
                    onCapture={(capturedImage) =>
                        setPortfolioImages((prev) =>
                            [...prev, { ...capturedImage, isRemote: false }].slice(0, 5)
                        )
                    }
                />
            </View>
        </SafeScreen>
    );
};

export default PostServiceScreen;



// import React, { useState, useEffect } from 'react';
// import { Alert } from 'react-native';
// import * as ImagePicker from 'expo-image-picker';
// import { useLocalSearchParams } from 'expo-router'; 
// import SafeScreen from '../../components/SafeScreen';
// import Header from '../../components/Header';
// import CreateServiceForm from '../../components/createService/CreateServiceForm'; 

// export interface SelectedFileMeta {
//     uri: string;
//     type: string;
//     name: string;
//     isRemote: boolean;
// }

// const PostServiceScreen = () => {
//     const params = useLocalSearchParams(); 
//     const [showModal, setShowModal] = useState(true); 
//     const [editingService, setEditingService] = useState<any | null>(null);
//     const [portfolioImages, setPortfolioImages] = useState<SelectedFileMeta[]>([]);

//     useEffect(() => {
//         if (params?.serviceProviderData) {
//             try {
//                 const parsedService = JSON.parse(params.serviceProviderData as string);
//                 setEditingService(parsedService);
//                 setShowModal(true); 
                
//                 // If profile already contains remote images on Cloudinary, seed them into the array
//                 if (parsedService.portfolioImages && parsedService.portfolioImages.length > 0) {
//                     const mappedRemoteImages = parsedService.portfolioImages.map((url: string, index: number) => ({
//                         uri: url,
//                         type: 'image/jpeg',
//                         name: `portfolio_remote_${index}.jpg`,
//                         isRemote: true
//                     }));
//                     setPortfolioImages(mappedRemoteImages);
//                 }
//             } catch (error) {
//                 console.error("Failed to parse service entity parameters:", error);
//             }
//         }
//     }, [params?.serviceProviderData]); 

//     const takePhoto = async () => {
//         if (portfolioImages.length >= 5) {
//             Alert.alert("Limit Reached", "You can upload a maximum of 5 portfolio pictures for your business.");
//             return;
//         }

//         const { status } = await ImagePicker.requestCameraPermissionsAsync();
//         if (status !== 'granted') {
//             Alert.alert("Permission Denied", "We need camera permissions to capture work samples.");
//             return;
//         }

//         const result = await ImagePicker.launchCameraAsync({
//             mediaTypes: ['images'],
//             quality: 0.8,
//         });

//         if (!result.canceled && result.assets && result.assets.length > 0) {
//             // 🔑 Fixed: Read explicitly from index [0] array block
//             const asset = result.assets[0];
//             const capturedImage = {
//                 uri: asset.uri,
//                 type: asset.mimeType || 'image/jpeg',
//                 name: asset.fileName || `portfolio_cam_${Date.now()}.jpg`,
//                 isRemote: false
//             };
//             setPortfolioImages(prev => [...prev, capturedImage]);
//         }
//     };

//     const pickImages = async () => {
//         if (portfolioImages.length >= 5) {
//             Alert.alert("Limit Reached", "You can upload a maximum of 5 portfolio pictures for your business.");
//             return;
//         }

//         const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
//         if (status !== 'granted') {
//             Alert.alert("Permission Denied", "We need gallery permissions to upload work samples.");
//             return;
//         }

//         const remainingSlots = 5 - portfolioImages.length;

//         const result = await ImagePicker.launchImageLibraryAsync({
//             mediaTypes: ['images'],
//             allowsMultipleSelection: true, 
//             selectionLimit: remainingSlots,
//             quality: 0.8,
//         });

//         if (!result.canceled && result.assets && result.assets.length > 0) {
//             // 🔑 Fixed Type: Mapped asset arrays strictly typed as SelectedFileMeta[]
//             const mappedAssets: SelectedFileMeta[] = result.assets.map((asset) => ({
//                 uri: asset.uri,
//                 type: asset.mimeType || 'image/jpeg',
//                 name: asset.fileName || `portfolio_img_${Date.now()}.jpg`,
//                 isRemote: false
//             }));

//             setPortfolioImages(prev => [...prev, ...mappedAssets].slice(0, 5));
//         }
//     };

//     const removePortfolioImage = (indexToRemove: number) => {
//         setPortfolioImages(prev => prev.filter((_, index) => index !== indexToRemove));
//     };

//     return (
//         <SafeScreen>
//             <Header title={editingService ? 'Edit Trade Profile' : 'Register Business'} />

//             <CreateServiceForm
//                 showModal={showModal}
//                 setShowModal={setShowModal}
//                 editingService={editingService}
//                 setEditingService={setEditingService}
//                 portfolioImages={portfolioImages}
//                 setPortfolioImages={setPortfolioImages}
//                 pickImages={pickImages}
//                 takePhoto={takePhoto} 
//                 removePortfolioImage={removePortfolioImage}
//             />
//         </SafeScreen>
//     );
// };

// export default PostServiceScreen;
