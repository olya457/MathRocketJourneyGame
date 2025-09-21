import React, { useRef, useState, useMemo, useCallback, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Image,
  Text,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Dimensions,
  Pressable,
  SafeAreaView,
  StatusBar,
  Animated,
  Easing,
  Platform,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../App';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

const { width: W, height: H } = Dimensions.get('window');
const IS_SMALL = H < 720 || W < 360;

const PAGES = [
  {
    key: 'p1',
    img: require('../assets/onboarding1.png'),
    title: 'SOLVE BY NUMBER',
    text:
      'Every mission asks a math or logic question with a single numeric answer. Enter it to launch the next step. 🚀',
  },
  {
    key: 'p2',
    img: require('../assets/onboarding2.png'),
    title: 'ROCKET TO PLANET',
    text:
      'In Speed Game, answers orbit like planets. Steer fast and lock onto the correct one before the timer burns out. ⏱️🛰️',
  },
] as const;

export default function OnboardingScreen({ navigation }: Props) {
  const listRef = useRef<FlatList>(null);
  const [index, setIndex] = useState(0);
  const [locked, setLocked] = useState(false);

  const imgW = IS_SMALL ? 310 : 345;
  const imgH = IS_SMALL ? 376 : 420;
  const titleSize = IS_SMALL ? 24 : 28;
  const textSize = IS_SMALL ? 15 : 16;
  const btnW = IS_SMALL ? 250 : 280;
  const btnH = IS_SMALL ? 58 : 64;
  const topOffset = IS_SMALL ? 20 : 34;
  const gapImageText = IS_SMALL ? 26 : 26;
  const dotsBottom = IS_SMALL ? 36 : 46;

  const anims = useMemo(
    () =>
      PAGES.map(() => ({
        opacity: new Animated.Value(0),
        translateY: new Animated.Value(16),
      })),
    []
  );

  const playIn = useCallback(
    (i: number) => {
      const a = anims[i];
      Animated.parallel([
        Animated.timing(a.opacity, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(a.translateY, {
          toValue: 0,
          duration: 520,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    },
    [anims]
  );

  useEffect(() => {
    playIn(0);
  }, [playIn]);

  useEffect(() => {
    playIn(index);
    if (index === 1) setLocked(true);
  }, [index, playIn]);

  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const i = Math.round(e.nativeEvent.contentOffset.x / W);
      if (i !== index) setIndex(i);
    },
    [index]
  );

  const renderItem = useCallback(
    ({ item, index: i }: { item: typeof PAGES[number]; index: number }) => (
      <View style={[styles.page, { width: W, paddingTop: topOffset }]}>
        <Animated.View
          style={{
            alignItems: 'center',
            opacity: anims[i].opacity,
            transform: [{ translateY: anims[i].translateY }],
          }}
        >
          <Image source={item.img} style={{ width: imgW, height: imgH, borderRadius: 20 }} resizeMode="cover" />
          <View style={{ width: imgW, marginTop: gapImageText }}>
            <Text style={[styles.title, { fontSize: titleSize }]}>{item.title}</Text>
            <Text style={[styles.text, { fontSize: textSize }]}>{item.text}</Text>
          </View>
          {i === 1 && (
            <Pressable onPress={() => navigation.replace('Main')} style={{ marginTop: 18 }} hitSlop={8}>
              <Image
                source={require('../assets/onboarding_button.png')}
                style={{ width: btnW, height: btnH }}
                resizeMode="contain"
              />
            </Pressable>
          )}
        </Animated.View>
      </View>
    ),
    [anims, btnH, btnW, imgH, imgW, navigation, titleSize, textSize, topOffset, gapImageText]
  );

  const keyExtractor = useMemo(() => (item: typeof PAGES[number]) => item.key, []);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <FlatList
        ref={listRef}
        data={PAGES}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        bounces={false}
        scrollEnabled={!locked}
      />
      <View style={[styles.dots, { bottom: dotsBottom }]}>
        {PAGES.map((_, i) => (
          <View key={`dot-${i}`} style={[styles.dot, i === index && styles.dotActive]} />
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#030F29',
  },
  page: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    color: '#FFFFFF',
    fontWeight: Platform.OS === 'ios' ? '800' : '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  text: {
    color: '#D9E1F2',
    lineHeight: 22,
    textAlign: 'left',
  },
  dots: {
    position: 'absolute',
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    columnGap: 8,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#1C2A46',
  },
  dotActive: {
    backgroundColor: '#FFD761',
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
