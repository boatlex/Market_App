import React, { useEffect, useRef } from 'react';
import { View, Text, Image, Animated, Easing, ImageSourcePropType } from 'react-native';

interface AnimatedSplashScreenProps {
    logoSource?: ImageSourcePropType;
    appName?: string;
    subtitle?: string;
    backgroundColor?: string;
    duration?: number;
    onFinish?: () => void;
}

export default function AnimatedSplashScreen({
    logoSource = require('../../assets/images/Didwa_Logo.png'),
    appName = 'Didwa',
    subtitle = 'Buy, Sell, Services & Jobs',
    backgroundColor = '#208AEF',
    duration = 5000,
    onFinish,
}: AnimatedSplashScreenProps) {
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.8)).current;
    const pulseAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        const pulseLoop = Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, {
                    toValue: 1.06,
                    duration: 900,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.timing(pulseAnim, {
                    toValue: 1,
                    duration: 900,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
            ])
        );

        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 450,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
            Animated.spring(scaleAnim, {
                toValue: 1,
                friction: 6,
                tension: 45,
                useNativeDriver: true,
            }),
        ]).start(() => {
            pulseLoop.start();
        });

        const timer = setTimeout(() => {
            onFinish?.();
        }, duration);

        return () => {
            clearTimeout(timer);
            pulseLoop.stop();
        };
    }, [fadeAnim, scaleAnim, pulseAnim, duration, onFinish]);

    return (
        <View
            style={{ backgroundColor }}
            className="flex-1 items-center justify-center px-6"
        >
            <Animated.View
                style={{
                    opacity: fadeAnim,
                    transform: [{ scale: Animated.multiply(scaleAnim, pulseAnim) }],
                }}
                className="items-center"
            >
                <View
                    style={{
                        width: 140,
                        height: 140,
                        borderRadius: 32,
                        overflow: 'hidden',
                    }}
                    className="bg-white/15 border-2 border-white/30 items-center justify-center shadow-lg"
                >
                    <Image
                        source={logoSource}
                        style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
                    />
                </View>

                <Text className="text-white text-2xl font-black tracking-tight mt-4">
                    {appName}
                </Text>
                {subtitle ? (
                    <Text className="text-blue-100 text-xs mt-1">{subtitle}</Text>
                ) : null}
            </Animated.View>
        </View>
    );
}
