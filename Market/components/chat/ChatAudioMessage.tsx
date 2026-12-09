import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer } from 'expo-audio';

interface ChatAudioMessageProps {
  fileUrl: string;
  duration: number;
  isPeer: boolean;
}

export const ChatAudioMessage: React.FC<ChatAudioMessageProps> = ({ fileUrl, duration, isPeer }) => {
  const player = useAudioPlayer(fileUrl);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoaded, setIsLoaded] = useState(true);

  useEffect(() => {
    const statusSubscription = player.addListener('playbackStatusUpdate', (status) => {
      setIsLoaded(status.isLoaded);
      setIsPlaying(status.playing);

      const effectiveDuration = status.duration || duration;
      if (status.isLoaded && !status.playing && effectiveDuration > 0 && status.currentTime >= effectiveDuration) {
        player.seekTo(0);
      }
    });

    return () => {
      statusSubscription.remove();
    };
  }, [player, duration]);

  const handlePlayPause = () => {
    if (player.playing) {
      player.pause();
    } else {
      if (duration > 0 && player.currentTime >= duration) {
        player.seekTo(0);
      }
      player.play();
    }
  };

  const formatTime = (secs: number) => {
    const rounded = Math.round(secs);
    const mins = Math.floor(rounded / 60);
    const remaining = rounded % 60;
    return `${mins}:${remaining < 10 ? '0' : ''}${remaining}`;
  };

  return (
    <View className="flex-row items-center gap-3 px-1 py-1 w-[180px]">
      <TouchableOpacity
        onPress={handlePlayPause}
        className={`w-8 h-8 rounded-full items-center justify-center ${isPeer ? 'bg-blue-600' : 'bg-blue-700'}`}
      >
        {!isLoaded && !fileUrl.startsWith('blob:') && !fileUrl.startsWith('file://') ? (
          <ActivityIndicator size="small" color="#FFF" />
        ) : (
          <Ionicons name={isPlaying ? 'pause' : 'play'} size={16} color="#FFF" />
        )}
      </TouchableOpacity>
      <View className="flex-1">
        <Text className={`text-xs font-bold ${isPeer ? 'text-gray-800' : 'text-white'}`}>
          Voice Note
        </Text>
        <Text className={`text-[10px] mt-0.5 ${isPeer ? 'text-gray-500' : 'text-blue-200'}`}>
          {formatTime(duration || 0)}
        </Text>
      </View>
    </View>
  );
};
