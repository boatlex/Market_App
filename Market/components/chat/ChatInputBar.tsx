import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { PendingAttachment } from './ChatAttatchmentPreview';

interface ChatInputBarProps {
  text: string;
  onChangeText: (value: string) => void;
  onSend: () => void;
  onPickImage: () => void;
  onTakePhoto?: () => void;
  onPickDocument?: () => void;
  onOpenMemePicker: () => void;
  isRecording: boolean;
  recordingDuration: number;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onCancelRecording: () => void;
  pendingAttachment: PendingAttachment | null;
  isSending?: boolean;
  bottomInset: number;
}

export const ChatInputBar: React.FC<ChatInputBarProps> = ({
  text,
  onChangeText,
  onSend,
  onPickImage,
  onTakePhoto,
  onPickDocument,
  onOpenMemePicker,
  isRecording,
  recordingDuration,
  onStartRecording,
  onStopRecording,
  onCancelRecording,
  pendingAttachment,
  isSending = false,
  bottomInset,
}) => {
  const formatDuration = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
  };

  const canSend = text.trim().length > 0 || Boolean(pendingAttachment);
  const isTextInputLocked =
    pendingAttachment?.type === 'voice' || pendingAttachment?.type === 'meme';
  const isMultiline = text.includes('\n') || text.length > 40;

 const handleKeyPress: React.ComponentProps<typeof TextInput>['onKeyPress'] = (e) => {
  if (Platform.OS !== 'web') return;

  const nativeEvent = e.nativeEvent as any;
  if (nativeEvent.key === 'Enter' && !nativeEvent.shiftKey) {
    e.preventDefault?.();
    nativeEvent.preventDefault?.();
    if (canSend && !isSending) {
      onSend();
    }
  }
};


  return (
    <View
      style={{ paddingBottom: Math.max(bottomInset, 8) }}
      className="px-3 pt-2 border-t border-gray-200 bg-white flex-row items-end"
    >
      {isRecording ? (
        <View className="flex-1 flex-row items-center justify-between bg-red-50 px-4 py-2.5 rounded-full">
          <TouchableOpacity onPress={onCancelRecording}>
            <Ionicons name="trash-outline" size={22} color="#ef4444" />
          </TouchableOpacity>

          <View className="flex-row items-center">
            <View className="w-2.5 h-2.5 rounded-full bg-red-500 mr-2" />
            <Text className="text-red-600 font-semibold">
              Recording {formatDuration(recordingDuration)}
            </Text>
          </View>

          <TouchableOpacity onPress={onStopRecording}>
            <Ionicons name="stop-circle" size={24} color="#2563eb" />
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {/* WhatsApp-style unified rounded input pill */}
          <View
            className={`flex-1 flex-row ${
              isMultiline ? 'items-end' : 'items-center'
            } min-h-[44px] rounded-3xl px-2 py-1 border border-gray-200 ${
              isTextInputLocked ? 'bg-gray-100/60' : 'bg-gray-100'
            }`}
          >
            {/* Left: Sticker / Meme Picker + Gallery Image Picker */}
            <View className={`flex-row items-center ${isMultiline ? 'mb-0.5' : ''}`}>
              <TouchableOpacity
                onPress={onOpenMemePicker}
                className="p-1.5 items-center justify-center"
                hitSlop={6}
                accessibilityLabel="Open memes"
              >
                <MaterialCommunityIcons name="sticker-outline" size={23} color="#6b7280" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onPickImage}
                className="p-1.5 items-center justify-center"
                hitSlop={6}
                accessibilityLabel="Choose photo from gallery"
              >
                <Ionicons name="image-outline" size={22} color="#6b7280" />
              </TouchableOpacity>
            </View>

            {/* Center: Expandable Text Input */}
                        {/* Center: Expandable Text Input */}
            <TextInput
              value={text}
              onChangeText={onChangeText}
              onKeyPress={handleKeyPress}
              editable={!isTextInputLocked}
              placeholder={
                pendingAttachment?.type === 'image' || pendingAttachment?.type === 'document'
                  ? 'Add a caption...'
                  : isTextInputLocked
                  ? 'Tap send to share attachment...'
                  : 'Message'
              }
              placeholderTextColor="#9ca3af"
              multiline
              numberOfLines={1}
              textAlignVertical="center"
              style={
                Platform.OS === 'web'
                  ? ({
                      outlineStyle: 'none',
                      paddingTop: 0,
                      paddingBottom: 0,
                      lineHeight: 22,
                      ...(isMultiline ? {} : { height: 22 }),
                    } as any)
                  : undefined
              }
              className={`flex-1 px-1.5 text-base max-h-28 ${
                Platform.OS === 'web' ? 'py-0' : 'py-1.5'
              } ${isTextInputLocked ? 'text-gray-400' : 'text-gray-900'}`}
            />


            {/* Right inside pill: Document & Camera Icons */}
            <View className={`flex-row items-center ${isMultiline ? 'mb-0.5' : ''}`}>
              {onPickDocument && (
                <TouchableOpacity
                  onPress={onPickDocument}
                  className="p-1.5 items-center justify-center"
                  hitSlop={6}
                  accessibilityLabel="Attach document"
                >
                  <Ionicons
                    name="attach-outline"
                    size={23}
                    color="#6b7280"
                    style={{ transform: [{ rotate: '-45deg' }] }}
                  />
                </TouchableOpacity>
              )}

              {onTakePhoto && text.trim().length === 0 && (
                <TouchableOpacity
                  onPress={onTakePhoto}
                  className="p-1.5 items-center justify-center"
                  hitSlop={6}
                  accessibilityLabel="Take photo"
                >
                  <MaterialCommunityIcons name="camera-outline" size={23} color="#6b7280" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Far Right: Circular Send or Mic Button */}
          {canSend ? (
            <TouchableOpacity
              onPress={onSend}
              disabled={isSending}
              className="ml-2 w-11 h-11 rounded-full bg-blue-600 items-center justify-center shadow-xs"
            >
              {isSending ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Ionicons name="send" size={18} color="#ffffff" style={{ marginLeft: 2 }} />
              )}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={onStartRecording}
              className="ml-2 w-11 h-11 rounded-full bg-blue-600 items-center justify-center shadow-xs"
            >
              <Ionicons name="mic" size={22} color="#ffffff" />
            </TouchableOpacity>
          )}
        </>
      )}
    </View>
  );
};




// import React from 'react';
// import {
//   View,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   ActivityIndicator,
// } from 'react-native';
// import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
// import { PendingAttachment } from './ChatAttatchmentPreview';

// interface ChatInputBarProps {
//   text: string;
//   onChangeText: (value: string) => void;
//   onSend: () => void;
//   onPickImage: () => void;
//   onTakePhoto?: () => void;
//   onPickDocument?: () => void;
//   onOpenMemePicker: () => void;
//   isRecording: boolean;
//   recordingDuration: number;
//   onStartRecording: () => void;
//   onStopRecording: () => void;
//   onCancelRecording: () => void;
//   pendingAttachment: PendingAttachment | null;
//   isSending?: boolean;
//   bottomInset: number;
// }

// export const ChatInputBar: React.FC<ChatInputBarProps> = ({
//   text,
//   onChangeText,
//   onSend,
//   onPickImage,
//   onTakePhoto,
//   onPickDocument,
//   onOpenMemePicker,
//   isRecording,
//   recordingDuration,
//   onStartRecording,
//   onStopRecording,
//   onCancelRecording,
//   pendingAttachment,
//   isSending = false,
//   bottomInset,
// }) => {
//   const formatDuration = (secs: number) => {
//     const mins = Math.floor(secs / 60);
//     const rem = secs % 60;
//     return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
//   };

//   const canSend = text.trim().length > 0 || Boolean(pendingAttachment);
//   const isTextInputLocked =
//     pendingAttachment?.type === 'voice' || pendingAttachment?.type === 'meme';

//   return (
//     <View
//       style={{ paddingBottom: Math.max(bottomInset, 8) }}
//       className="px-3 pt-2 border-t border-gray-200 bg-white flex-row items-end"
//     >
//       {isRecording ? (
//         <View className="flex-1 flex-row items-center justify-between bg-red-50 px-4 py-2.5 rounded-full">
//           <TouchableOpacity onPress={onCancelRecording}>
//             <Ionicons name="trash-outline" size={22} color="#ef4444" />
//           </TouchableOpacity>

//           <View className="flex-row items-center">
//             <View className="w-2.5 h-2.5 rounded-full bg-red-500 mr-2" />
//             <Text className="text-red-600 font-semibold">
//               Recording {formatDuration(recordingDuration)}
//             </Text>
//           </View>

//           <TouchableOpacity onPress={onStopRecording}>
//             <Ionicons name="stop-circle" size={24} color="#2563eb" />
//           </TouchableOpacity>
//         </View>
//       ) : (
//         <>
//           {/* WhatsApp-style unified rounded input pill */}
//           <View
//             className={`flex-1 flex-row items-end rounded-3xl px-2 py-1 border border-gray-200 ${
//               isTextInputLocked ? 'bg-gray-100/60' : 'bg-gray-100'
//             }`}
//           >
//             {/* Left: Sticker / Meme Picker */}
//             <TouchableOpacity
//               onPress={onOpenMemePicker}
//               className="p-1.5 mb-0.5"
//               hitSlop={6}
//               accessibilityLabel="Open memes"
//             >
//               <MaterialCommunityIcons name="sticker-outline" size={23} color="#6b7280" />
//             </TouchableOpacity>
            
//               {/* image picker from Gallary/photo */}
//              <TouchableOpacity
//                 onPress={onPickImage}
//                 className="p-1.5"
//                 hitSlop={6}
//                 accessibilityLabel="Choose photo from gallery"
//               >
//                 <Ionicons name="image-outline" size={22} color="#6b7280" />
//               </TouchableOpacity>

//             {/* Center: Expandable Text Input */}
//             <TextInput
//               value={text}
//               onChangeText={onChangeText}
//               editable={!isTextInputLocked}
//               placeholder={
//                 pendingAttachment?.type === 'image' || pendingAttachment?.type === 'document'
//                   ? 'Add a caption...'
//                   : isTextInputLocked
//                   ? 'Tap send to share attachment...'
//                   : 'Message'
//               }
//               placeholderTextColor="#9ca3af"
//               multiline
//               className={`flex-1 px-1.5 py-1.5 text-base max-h-28 ${
//                 isTextInputLocked ? 'text-gray-400' : 'text-gray-900'
//               }`}
//             />

//             {/* Right inside pill: Document, Gallery & WhatsApp-style Camera Icons */}
//             <View className="flex-row items-center mb-0.5">
//               {onPickDocument && (
//                 <TouchableOpacity
//                   onPress={onPickDocument}
//                   className="p-1.5"
//                   hitSlop={6}
//                   accessibilityLabel="Attach document"
//                 >
//                   <Ionicons
//                     name="attach-outline"
//                     size={23}
//                     color="#6b7280"
//                     style={{ transform: [{ rotate: '-45deg' }] }}
//                   />
//                 </TouchableOpacity>
//               )}

             

//               {onTakePhoto && text.trim().length === 0 && (
//                 <TouchableOpacity
//                   onPress={onTakePhoto}
//                   className="p-1.5"
//                   hitSlop={6}
//                   accessibilityLabel="Take photo"
//                 >
//                   <MaterialCommunityIcons name="camera-outline" size={23} color="#6b7280" />
//                 </TouchableOpacity>
//               )}
//             </View>
//           </View>

//           {/* Far Right: Circular Send or Mic Button */}
//           {canSend ? (
//             <TouchableOpacity
//               onPress={onSend}
//               disabled={isSending}
//               className="ml-2 w-11 h-11 rounded-full bg-blue-600 items-center justify-center shadow-xs"
//             >
//               {isSending ? (
//                 <ActivityIndicator size="small" color="#ffffff" />
//               ) : (
//                 <Ionicons name="send" size={18} color="#ffffff" style={{ marginLeft: 2 }} />
//               )}
//             </TouchableOpacity>
//           ) : (
//             <TouchableOpacity
//               onPress={onStartRecording}
//               className="ml-2 w-11 h-11 rounded-full bg-blue-600 items-center justify-center shadow-xs"
//             >
//               <Ionicons name="mic" size={22} color="#ffffff" />
//             </TouchableOpacity>
//           )}
//         </>
//       )}
//     </View>
//   );
// };
