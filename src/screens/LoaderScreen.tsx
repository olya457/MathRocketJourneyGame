import React, { useEffect, useMemo, useRef } from 'react';
import {
  View,
  StyleSheet,
  StatusBar,
  Animated,
  Easing,
  ImageSourcePropType,
  Dimensions,
  Platform,
  Text as RNText,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../App';

const ROCKET: ImageSourcePropType = require('../assets/rocket.png');
const STAR: ImageSourcePropType = require('../assets/Layer_1.png');

type Props = NativeStackScreenProps<RootStackParamList, 'Loader'>;

const { width: W, height: H } = Dimensions.get('window');

const IS_SMALL = H < 720 || W < 360;
const ROCKET_SIZE = IS_SMALL ? 300 : 362;
const TITLE_FONT = IS_SMALL ? 32 : 38;
const BASE_STAR_SIZE = IS_SMALL ? 52 : 64;     
const STAR_COUNT = IS_SMALL ? 14 : 18;     
const SCALES = IS_SMALL ? [0.5, 0.65, 0.8, 0.95] : [0.45, 0.6, 0.8, 1.0, 1.1];
const DUR = [1600, 2100, 2600, 3200];        

const Star: React.FC<{
  x: number; 
  y: number; 
  scale: number;
  opacity: Animated.Value;
  pulse: Animated.Value;
  source: ImageSourcePropType;
}> = ({ x, y, scale, opacity, pulse, source }) => {
  
  const interpolatedScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [scale, scale * 1.08],
  });

  return (
    <Animated.Image
      source={source}
      resizeMode="contain"
      style={[
        styles.star,
        {
          left: x,
          top: y,
          transform: [{ scale: interpolatedScale }],
          opacity,
        },
      ]}
    />
  );
};

function seededRandom(seed: number) {
  const x = Math.sin(seed * 999.73) * 43758.5453;
  return x - Math.floor(x);
}

type StarCfg = {
  x: number;
  y: number;
  scale: number;
  opacity: Animated.Value;
  pulse: Animated.Value;
  start: () => void;
};

export default function LoaderScreen({ navigation }: Props) {
  
  const stars = useMemo<StarCfg[]>(() => {
    const placed: { x: number; y: number; r: number }[] = [];
    const cfgs: StarCfg[] = [];

    const PAD = 12;
    const MIN_Y = PAD;
    const MAX_Y = H - PAD - BASE_STAR_SIZE;
    const MIN_X = PAD;
    const MAX_X = W - PAD - BASE_STAR_SIZE;

    let tries = 0;
    for (let i = 0; i < STAR_COUNT && tries < STAR_COUNT * 80; ) {
      tries++;
    
      const sx = MIN_X + Math.floor(seededRandom(i + tries + 1) * (MAX_X - MIN_X));
      const sy = MIN_Y + Math.floor(seededRandom(i + tries + 2.7) * (MAX_Y - MIN_Y));
      const scale = SCALES[(i + tries) % SCALES.length];
      const radius = (BASE_STAR_SIZE * scale) / 2;

      const cx = sx + radius;
      const cy = sy + radius;
      const ok = placed.every(p => {
        const dx = p.x - cx;
        const dy = p.y - cy;
        const dist2 = dx * dx + dy * dy;
        const minD = p.r + radius + 8; 
        return dist2 >= minD * minD;
      });

      if (!ok) continue;

      placed.push({ x: cx, y: cy, r: radius });

      const opacity = new Animated.Value(0.35 + seededRandom(i + 4.9) * 0.45);
      const pulse = new Animated.Value(0);

      const duration = DUR[(i + 3) % DUR.length];
      const delay = Math.round(seededRandom(i + 6.1) * 900);

      const loop = Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(opacity, {
              toValue: 0.95,
              duration: Math.round(duration * 0.55),
              easing: Easing.inOut(Easing.quad),
              useNativeDriver: true,
              delay,
            }),
            Animated.timing(pulse, {
              toValue: 1,
              duration: Math.round(duration * 0.55),
              easing: Easing.inOut(Easing.quad),
              useNativeDriver: true,
              delay,
            }),
          ]),
          Animated.parallel([
            Animated.timing(opacity, {
              toValue: 0.3,
              duration: Math.round(duration * 0.45),
              easing: Easing.inOut(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.timing(pulse, {
              toValue: 0,
              duration: Math.round(duration * 0.45),
              easing: Easing.inOut(Easing.quad),
              useNativeDriver: true,
            }),
          ]),
        ])
      );

      cfgs.push({ x: sx, y: sy, scale, opacity, pulse, start: () => loop.start() });
      i++;
    }

    return cfgs;
  }, []);

  const rocketScale = useRef(new Animated.Value(0.85)).current;
  const rocketOpacity = useRef(new Animated.Value(0)).current;

  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleScale = useRef(new Animated.Value(0.65)).current;
  const titleTranslateY = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    stars.forEach(s => s.start());

    Animated.parallel([
      Animated.timing(rocketOpacity, {
        toValue: 1,
        duration: 520,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(rocketScale, {
        toValue: 1,
        damping: 10,
        mass: 0.9,
        stiffness: 140,
        useNativeDriver: true,
      }),
    ]).start();

    setTimeout(() => {
      Animated.parallel([
        Animated.timing(titleOpacity, {
          toValue: 1,
          duration: 520,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(titleScale, {
          toValue: 1,
          damping: 11,
          mass: 0.8,
          stiffness: 150,
          useNativeDriver: true,
        }),
        Animated.timing(titleTranslateY, {
          toValue: 0,
          duration: 700,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start();
    }, 220);

    const t = setTimeout(() => navigation.replace('Onboarding'), 3000);
    return () => clearTimeout(t);
  }, [navigation, stars, rocketOpacity, rocketScale, titleOpacity, titleScale, titleTranslateY]);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {stars.map((s, i) => (
        <Star
          key={`star-${i}`}
          x={s.x}
          y={s.y}
          scale={s.scale}
          opacity={s.opacity}
          pulse={s.pulse}
          source={STAR}
        />
      ))}

      <Animated.Image
        source={ROCKET}
        resizeMode="contain"
        style={[
          styles.rocket,
          { width: ROCKET_SIZE, height: ROCKET_SIZE },
          { opacity: rocketOpacity, transform: [{ scale: rocketScale }] },
        ]}
      />

      <AnimatedText
        style={[
          styles.title,
          { fontSize: TITLE_FONT },
          { opacity: titleOpacity, transform: [{ translateY: titleTranslateY }, { scale: titleScale }] },
        ]}
      >
        MATH ROCKET{'\n'}JOURNEY GAME
      </AnimatedText>
    </View>
  );
}

const AnimatedText = Animated.createAnimatedComponent(RNText);

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#030F29',
    alignItems: 'center',
    justifyContent: 'center',
  },
  star: {
    position: 'absolute',
    width: BASE_STAR_SIZE,
    height: BASE_STAR_SIZE,
  },
  rocket: {
    marginTop: IS_SMALL ? -8 : 0, 
  },
  title: {
    marginTop: IS_SMALL ? 6 : 8,
    textAlign: 'center',
    color: '#FFFFFF',
    fontWeight: Platform.OS === 'ios' ? '800' : '700',
    letterSpacing: 1.1,
    paddingHorizontal: 16,
  },
});
