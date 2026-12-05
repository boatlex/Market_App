import React, { useState, useEffect } from 'react';
import { Alert, View, Platform, TouchableOpacity } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import SafeScreen from '../../components/SafeScreen';
import Header from '../../components/Header';
import SeekJobForm from '../../components/lookForJob/SeekJobForm';
import ProfileMenuDrawer from '../../components/profile/ProfileMenuDrawer';
import { useAuth } from '../../contexts/authContext';
import useNotifications from '../../hooks/useNotifications';

export interface SelectedFileMeta {
    uri: string;
    type: string;
    name: string;
    isRemote: boolean;
}

const SeekJobAdScreen = () => {
    const params = useLocalSearchParams();
    const { user } = useAuth();
    const { unreadCount } = useNotifications();
    const isAdmin = user?.role === 'admin';

    const [showModal, setShowModal] = useState(true);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [editingSeekJob, setEditingSeekJob] = useState<any | null>(null);
    const [images, setImages] = useState<SelectedFileMeta[]>([]);
    const [resumeFile, setResumeFile] = useState<SelectedFileMeta | null>(null);

    useEffect(() => {
        if (params?.seekJobData) {
            try {
                const parsedJob = JSON.parse(params.seekJobData as string);
                setEditingSeekJob(parsedJob);
                setShowModal(true);

                if (parsedJob.profilePicture) {
                    setImages([{
                        uri: parsedJob.profilePicture,
                        type: 'image/jpeg',
                        name: 'profile.jpg',
                        isRemote: true,
                    }]);
                } else {
                    setImages([]);
                }

                if (parsedJob.resumeUrl) {
                    setResumeFile({
                        uri: parsedJob.resumeUrl,
                        type: 'application/pdf',
                        name: 'Attached Resume.pdf',
                        isRemote: true,
                    });
                } else {
                    setResumeFile(null);
                }
            } catch (error) {
                console.error("Failed to parse job entity parameters:", error);
            }
        } else {
            setEditingSeekJob(null);
            setImages([]);
            setResumeFile(null);
            setShowModal(true);
        }
    }, [params?.seekJobData]);


    const takePhoto = async () => {
        if (images.length >= 1) {
            Alert.alert("Limit Reached", "You can only upload 1 profile avatar image.");
            return;
        }

        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert("Permission Denied", "We need camera permissions to capture your photo.");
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
                name: asset.fileName || `profile_cam_${Date.now()}.jpg`,
                isRemote: false
            };
            setImages([capturedImage]);
        }
    };

    const pickImages = async () => {
        if (images.length >= 1) {
            Alert.alert("Limit Reached", "You can only upload 1 profile avatar image.");
            return;
        }

        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert("Permission Denied", "We need gallery permissions to upload your profile picture.");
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
                name: asset.fileName || `profile_img_${Date.now()}.jpg`,
                isRemote: false
            };
            setImages([selectedImage]);
        }
    };

    const pickResume = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: 'application/pdf',
                copyToCacheDirectory: true
            });

            if (result.canceled) return;

            const asset = result.assets[0];

            if (asset.size && asset.size > 5 * 1024 * 1024) {
                Alert.alert("File Overflow", "Please select a resume document smaller than 5MB.");
                return;
            }

            setResumeFile({
                uri: asset.uri,
                type: asset.mimeType || 'application/pdf',
                name: asset.name || `resume_${Date.now()}.pdf`,
                isRemote: false
            });
        } catch (error) {
            console.error("Failed to select resume:", error);
            Alert.alert("Selection Error", "An error occurred while fetching your document.");
        }
    };

    const removeImage = (indexToRemove: number) => {
        setImages(prev => prev.filter((_, index) => index !== indexToRemove));
    };

    const removeResume = () => {
        setResumeFile(null);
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
                        <Header title={editingSeekJob ? 'Edit Profile' : 'Create Profile'} />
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

                <SeekJobForm
                    showModal={showModal}
                    setShowModal={setShowModal}
                    editingJob={editingSeekJob}
                    setEditingJob={setEditingSeekJob}
                    images={images}
                    setImages={setImages}
                    pickImages={pickImages}
                    takePhoto={takePhoto}
                    removeImage={removeImage}
                    resumeFile={resumeFile}
                    pickResume={pickResume}
                    removeResume={removeResume}
                />

                <ProfileMenuDrawer
                    visible={isMenuOpen}
                    onClose={() => setIsMenuOpen(false)}
                    isAdmin={isAdmin}
                    unreadCount={unreadCount}
                />
            </View>
        </SafeScreen>
    );
};

export default SeekJobAdScreen;
