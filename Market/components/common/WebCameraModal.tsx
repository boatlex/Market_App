import React, { useRef, useState } from 'react';
import { Modal, View, Text, TouchableOpacity } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

interface WebCameraModalProps {
  visible: boolean;
  onClose: () => void;
  onCapture: (photo: { uri: string; type: string; name: string; file?: File }) => void;
}

export const WebCameraModal: React.FC<WebCameraModalProps> = ({
  visible,
  onClose,
  onCapture,
}) => {
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [isCapturing, setIsCapturing] = useState(false);

  const handleSnap = async () => {
    if (!cameraRef.current || isCapturing) return;
    try {
      setIsCapturing(true);
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.8 });
      if (photo?.uri) {
        const res = await fetch(photo.uri);
        const blob = await res.blob();
        const fileName = `webcam_${Date.now()}.jpg`;
        const file = new File([blob], fileName, { type: 'image/jpeg' });

        onCapture({
          uri: photo.uri,
          type: 'image/jpeg',
          name: fileName,
          file,
        });
        onClose();
      }
    } finally {
      setIsCapturing(false);
    }
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 items-center justify-center bg-black/75 p-4">
        <View className="w-full max-w-md overflow-hidden rounded-2xl bg-white">
          <View className="flex-row items-center justify-between border-b border-gray-200 px-4 py-3">
            <Text className="text-base font-semibold text-gray-900">Take a Photo</Text>
            <TouchableOpacity onPress={onClose} className="rounded-lg bg-gray-100 px-3 py-1">
              <Text className="text-sm font-medium text-gray-700">Close</Text>
            </TouchableOpacity>
          </View>

          {!permission?.granted ? (
            <View className="items-center p-6">
              <Text className="mb-4 text-center text-sm text-gray-600">
                Allow browser camera access to take a photo with your laptop webcam.
              </Text>
              <TouchableOpacity
                onPress={requestPermission}
                className="rounded-xl bg-gray-900 px-5 py-2.5"
              >
                <Text className="font-semibold text-white">Enable Camera</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View>
              <CameraView ref={cameraRef} facing="front" style={{ width: '100%', height: 340 }} />
              <View className="items-center bg-gray-900 py-4">
                <TouchableOpacity
                  onPress={handleSnap}
                  disabled={isCapturing}
                  className="rounded-full bg-white px-6 py-3"
                >
                  <Text className="font-bold text-gray-900">
                    {isCapturing ? 'Capturing...' : 'Capture Photo'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};
