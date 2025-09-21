import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  SafeAreaView, View, StyleSheet, FlatList, Image, Pressable, Text,
  Dimensions, Animated, Easing, Platform
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../App';

type Props = NativeStackScreenProps<RootStackParamList, 'Levels'>;

const TILE_OPEN = require('../assets/level_tile_open.png');
const TILE_LOCK = require('../assets/level_tile_lock.png');
const BTN_BACK  = require('../assets/btn_back_triangle.png');
const BTN_HINT  = require('../assets/btn_hint.png');

const { width: W, height: H } = Dimensions.get('window');
const IS_SMALL = W < 360 || H < 720;

const COLS = 5;
const H_PAD = 16;
const GAP   = IS_SMALL ? 10 : 12;
const TILE_SIZE = Math.floor((W - H_PAD * 2 - GAP * (COLS - 1)) / COLS);

const TOTAL_LEVELS = 60;

const STORAGE_UNLOCK = '@unlocked_level';
const STORAGE_HINTS  = '@hints_count';
const STORAGE_LAST   = '@last_level';

export default function LevelsScreen({ navigation }: Props) {
  const [unlocked, setUnlocked]  = useState(1);
  const [hints, setHints]        = useState(0);
  const [lastLevel, setLastLevel]= useState(1);

  const listRef = useRef<FlatList<number>>(null);

  const headerAnim = useRef(new Animated.Value(0)).current;
  const gridAnim   = useRef(new Animated.Value(0)).current;

  const data = useMemo(() => Array.from({ length: TOTAL_LEVELS }, (_, i) => i + 1), []);

  const loadProgress = useCallback(async () => {
    const u = Number((await AsyncStorage.getItem(STORAGE_UNLOCK)) || '1');
    const h = Number((await AsyncStorage.getItem(STORAGE_HINTS))  || '1');
    const l = Number((await AsyncStorage.getItem(STORAGE_LAST))   || '1');
    const uSafe = Math.max(1, Math.min(TOTAL_LEVELS, u));
    const lSafe = Math.max(1, Math.min(TOTAL_LEVELS, l));
    setUnlocked(uSafe);
    setHints(h);
    setLastLevel(lSafe);

    requestAnimationFrame(() => {
      try {
        listRef.current?.scrollToIndex({
          index: Math.max(0, lSafe - 1),
          animated: true,
          viewPosition: 0.5,
        });
      } catch {}
    });
  }, []);

  useEffect(() => { loadProgress(); }, [loadProgress]);
  useFocusEffect(useCallback(() => { loadProgress(); }, [loadProgress]));

  useEffect(() => {
    Animated.sequence([
      Animated.timing(headerAnim, { toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(gridAnim,   { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, [headerAnim, gridAnim]);

  const renderItem = ({ item: n }: { item: number }) => {
    const open = n <= unlocked;
    const isLast = n === lastLevel;
    return (
      <Pressable
        disabled={!open}
        onPress={() => navigation.navigate('GameLevel', { level: n })}
        style={{ width: TILE_SIZE, height: TILE_SIZE, margin: GAP / 2, alignItems: 'center', justifyContent: 'center' }}
      >
        <Image source={open ? TILE_OPEN : TILE_LOCK} style={{ width: TILE_SIZE, height: TILE_SIZE }} />
        {open && (
          <Text style={[styles.tileNum, isLast && styles.tileNumActive]}>
            {n}
          </Text>
        )}
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={{ height: Platform.OS === 'android' ? 60 : 0 }} />

      <Animated.View
        style={[
          styles.header,
          {
            opacity: headerAnim,
            transform: [{ translateY: headerAnim.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
          },
        ]}
      >
        <Pressable onPress={() => navigation.goBack()} hitSlop={10}>
          <Image source={BTN_BACK} style={styles.headerBtn} />
        </Pressable>

        <View style={styles.headerCenter}>
          <Text style={[styles.title, IS_SMALL && { fontSize: 16 }]}>LEVELS</Text>
          <Text style={[styles.progressText, IS_SMALL && { fontSize: 11 }]}>
            Answered {Math.min(unlocked - 1, TOTAL_LEVELS)}/{TOTAL_LEVELS}
          </Text>
        </View>

        <View style={styles.rightBtns}>
          <View style={styles.hintWrap}>
            <Image source={BTN_HINT} style={styles.headerBtn} />
            <View style={styles.badge}><Text style={styles.badgeText}>{hints}</Text></View>
          </View>
        </View>
      </Animated.View>

      <Animated.FlatList
        ref={listRef}
        contentContainerStyle={styles.grid}
        numColumns={COLS}
        data={data}
        keyExtractor={(n) => String(n)}
        renderItem={renderItem}
        ListFooterComponent={<View style={{ height: 12 }} />}
        style={{
          opacity: gridAnim,
          transform: [{ translateY: gridAnim.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
        }}
        getItemLayout={(data, index) => {
          const row = Math.floor(index / COLS);
          const rowH = TILE_SIZE + GAP;
          return { length: rowH, offset: row * rowH, index };
        }}
        initialNumToRender={30}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#071631' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: H_PAD, paddingTop: 6,
  },
  headerBtn: { width: 32, height: 32, resizeMode: 'contain' },

  headerCenter: { alignItems: 'center', justifyContent: 'center' },
  title: { color: '#FFD23B', fontSize: 18, fontWeight: '800' },
  progressText: { color: '#8ca2d1', fontSize: 12, marginTop: 2, fontWeight: '700' },

  rightBtns: { flexDirection: 'row', alignItems: 'center' },
  hintWrap: { position: 'relative' },
  badge: {
    position: 'absolute', right: -6, top: -6, backgroundColor: '#FFD23B', borderRadius: 10,
    minWidth: 20, height: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4,
  },
  badgeText: { color: '#101010', fontWeight: '800', fontSize: 12 },

  grid: {
    paddingHorizontal: H_PAD, paddingTop: 12, paddingBottom: 24,
    alignItems: 'center', justifyContent: 'center',
  },

  tileNum: { position: 'absolute', color: '#1b2442', fontWeight: '900', fontSize: 18 },
  tileNumActive: { color: '#FFFFFF' },
});
