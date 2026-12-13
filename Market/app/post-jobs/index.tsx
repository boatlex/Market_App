import React, { useState, useEffect } from 'react';
import { Alert, View, Platform, TouchableOpacity } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import SafeScreen from '../../components/SafeScreen';
import {CreateJobForm} from '../../components/createJob/CreateJobForm';
import Header from '../../components/Header';
import ProfileMenuDrawer from '../../components/profile/ProfileMenuDrawer';
import { WebCameraModal } from '../../components/common/WebCameraModal';
import { useAuth } from '../../contexts/authContext';
import useNotifications from '../../hooks/useNotifications';

const PostJobScreen = () => {
    const params = useLocalSearchParams();
    const { user } = useAuth();
    const { unreadCount } = useNotifications();
    const isAdmin = user?.role === 'admin';

    const [showModal, setShowModal] = useState(true);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isWebCameraOpen, setIsWebCameraOpen] = useState(false);
    const [editingJob, setEditingJob] = useState<any | null>(null);
    const [images, setImages] = useState<any[]>([]);

    const showAlert = (title: string, message: string) => {
        if (Platform.OS === 'web') {
            window.alert(`${title}\n\n${message}`);
        } else {
            Alert.alert(title, message);
        }
    };

    useEffect(() => {
        if (params?.jobData) {
            try {
                const parsedJob = JSON.parse(params.jobData as string);
                setEditingJob(parsedJob);
                setShowModal(true);

                if (parsedJob.image || parsedJob.bannerImage) {
                    const bannerUri = parsedJob.image || parsedJob.bannerImage;
                    setImages([{
                        uri: bannerUri,
                        type: 'image/jpeg',
                        name: 'job_banner.jpg',
                        isRemote: true,
                    }]);
                } else {
                    setImages([]);
                }
            } catch (error) {
                console.error("Failed to parse job entity parameters:", error);
            }
        } else {
            setEditingJob(null);
            setImages([]);
            setShowModal(true);
        }
    }, [params?.jobData]);

    const takePhoto = async () => {
        if (images.length >= 1) {
            showAlert("Limit Reached", "You can only upload 1 banner image for a job posting.");
            return;
        }

        if (Platform.OS === 'web') {
            setIsWebCameraOpen(true);
            return;
        }

        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
            showAlert("Permission Denied", "We need camera permissions to capture your corporate banner.");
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
                name: asset.fileName || `job_cam_${Date.now()}.jpg`,
                file: (asset as any).file,
                isRemote: false,
            };
            setImages([capturedImage]);
        }
    };

    const pickImages = async () => {
        if (images.length >= 1) {
            showAlert("Limit Reached", "You can only upload 1 banner image for a job posting.");
            return;
        }

        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            showAlert("Permission Denied", "We need gallery permissions to upload your company image.");
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsMultipleSelection: false,
            quality: 0.8,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
            const asset = result.assets[0];
            const selectedImage = {
                uri: asset.uri,
                type: asset.mimeType || 'image/jpeg',
                name: asset.fileName || `job_img_${Date.now()}.jpg`,
                file: (asset as any).file,
                isRemote: false,
            };

            setImages([selectedImage]);
        }
    };

    const removeImage = (indexToRemove: number) => {
        setImages(prev => prev.filter((_, index) => index !== indexToRemove));
    };

    return (
        <SafeScreen>
            <View
                className="flex-1 bg-white overflow-hidden"
                style={Platform.OS === 'web' ? { height: '100vh' as any } : undefined}
            >
                {/* Header with Menu Drawer Trigger */}
                <View className="flex-row items-center justify-between pr-4 bg-white">
                    <View className="flex-1">
                        <Header title={editingJob ? 'Edit Vacancy' : 'Post Job'} />
                    </View>

                    <TouchableOpacity
                        onPress={() => setIsMenuOpen(true)}
                        className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center relative"
                    >
                        <Ionicons name="menu-outline" size={20} color="#111827" />
                        {unreadCount > 0 && (
                            <View className="w-2.5 h-2.5 rounded-full bg-red-500 absolute top-1.5 right-1.5" />
                        )}
                    </TouchableOpacity>
                </View>

                <CreateJobForm
                    showModal={showModal}
                    setShowModal={setShowModal}
                    editingJob={editingJob}
                    setEditingJob={setEditingJob}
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
                    onCapture={(capturedImage) =>
                        setImages([{ ...capturedImage, isRemote: false }])
                    }
                />
            </View>
        </SafeScreen>
    );
};

export default PostJobScreen;


// import React, { useState, useEffect } from 'react';
// import { Alert } from 'react-native';
// import * as ImagePicker from 'expo-image-picker';
// import { useLocalSearchParams } from 'expo-router'; 
// import SafeScreen from '../../components/SafeScreen';
// import CreateJobForm from '../../components/createJob/CreateJobForm';
// import Header from '../../components/Header';

// const PostJobScreen = () => {
//     const params = useLocalSearchParams(); 
//     const [showModal, setShowModal] = useState(true); 
//     const [editingJob, setEditingJob] = useState<any | null>(null);
//     const [images, setImages] = useState<any[]>([]);


//     useEffect(() => {
//         if (params?.jobData) {
//             try {
//                 const parsedJob = JSON.parse(params.jobData as string);
//                 setEditingJob(parsedJob);
//                 setShowModal(true); 
//             } catch (error) {
//                 console.error("Failed to parse job entity parameters:", error);
//             }
//         }
//     }, [params?.jobData]);

//     const takePhoto = async () => {
//         if (images.length >= 1) {
//             Alert.alert("Limit Reached", "You can only upload 1 banner image for a job posting.");
//             return;
//         }

//         const { status } = await ImagePicker.requestCameraPermissionsAsync();
//         if (status !== 'granted') {
//             Alert.alert("Permission Denied", "We need camera permissions to capture your corporate banner.");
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
//                 name: asset.fileName || `job_cam_${Date.now()}.jpg`,
//                 isRemote: false
//             };
//             setImages([capturedImage]);
//         }
//     };

//     const pickImages = async () => {
//         if (images.length >= 1) {
//             Alert.alert("Limit Reached", "You can only upload 1 banner image for a job posting.");
//             return;
//         }

//         const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
//         if (status !== 'granted') {
//             Alert.alert("Permission Denied", "We need gallery permissions to upload your company image.");
//             return;
//         }

//         const result = await ImagePicker.launchImageLibraryAsync({
//             mediaTypes: ['images'],
//             allowsMultipleSelection: false, 
//             quality: 0.8,
//         });

//         if (!result.canceled && result.assets && result.assets.length > 0) {
//             const asset = result.assets[0];
//             const selectedImage = {
//                 uri: asset.uri,
//                 type: asset.mimeType || 'image/jpeg',
//                 name: asset.fileName || `job_img_${Date.now()}.jpg`,
//                 isRemote: false
//             };
            
//             setImages([selectedImage]);
//         }
//     };

//     const removeImage = (indexToRemove: number) => {
//         setImages(prev => prev.filter((_, index) => index !== indexToRemove));
//     };

//     return (
//         <SafeScreen>
//             <Header title={editingJob ? 'Edit Vacancy' : 'Post Job'} />

//             <CreateJobForm
//                 showModal={showModal}
//                 setShowModal={setShowModal}
//                 editingJob={editingJob}
//                 setEditingJob={setEditingJob}
//                 images={images}
//                 setImages={setImages}
//                 pickImages={pickImages}
//                 takePhoto={takePhoto} 
//                 removeImage={removeImage}
//             />
//         </SafeScreen>
//     );
// };

// export default PostJobScreen;
