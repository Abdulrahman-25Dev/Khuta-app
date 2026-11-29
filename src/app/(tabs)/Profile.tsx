import React, { useRef, useState } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Switch,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { useRouter, Href } from 'expo-router';
import {
  User,
  Target,
  Palette,
  Bell,
  ChevronLeft,
  Award,
  Ruler,
  Weight,
  Camera,
  Sun,
  Moon,
  Check,
  Sprout,
  Footprints,
  Zap,
  Flame,
  Crown,
  Trophy,
  Store,
  Coins,
  Languages,
  LucideIcon,
  BadgeInfo,
  Droplets,
  Coffee,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import {
  useAppStore,
  colorPalettes,
  AccentColor,
} from '../../../store/useAppStore';
import { EditProfileModal, FieldType } from '../../components/EditProfileModal';
import AppText from '../../components/AppText';
import { appThemes, profileBanners } from '../../data/storeCatalog';
import { useTheme } from '../../context/ThemeContext';
import { showCustomModal } from '../../store/useModalStore';
import { getUserLevel } from '../../utils/levelUtils';
import { changeLanguage, type AppLanguage } from '../../i18n/i18next';

const levelIcons: Record<number, LucideIcon> = {
  1: Sprout,
  2: Footprints,
  3: Zap,
  4: Flame,
  5: Award,
  6: Crown,
  7: Trophy,
};

const Profile = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const rowDirection = i18n.dir() === 'rtl' ? 'flex-row-reverse' : 'flex-row';
  const textAlignment = i18n.dir() === 'rtl' ? 'text-right' : 'text-left';
  const isArabic = i18n.resolvedLanguage === 'ar';
  const languageSheetRef = useRef<BottomSheet>(null);

  const {
    user,
    updateUser,
    history,
    totalCoins,
    selectProfileTheme,
    toggleTheme,
    notificationsEnabled,
    setNotificationsEnabled,
  } = useAppStore();

  const { isDarkMode, accent, bg, card, border, text, subText, theme } =
    useTheme();
  const isDark = isDarkMode;

  const currentProfileBannerId = useAppStore((s) => s.currentProfileBannerId);
  const banner =
    profileBanners.find((b) => b.id === currentProfileBannerId) ??
    profileBanners[0];

  const totalSteps = history.reduce((sum, log) => sum + log.steps, 0);
  const totalCalories = history.reduce((sum, log) => sum + log.calories, 0);

  const bestStreak = (() => {
    const goalDates = history
      .filter((log) => log.goalReached)
      .map((log) => log.date)
      .sort();

    let best = 0;
    let current = 0;
    let prevTime = 0;

    for (const dateStr of goalDates) {
      const time = new Date(dateStr + 'T00:00:00').getTime();
      if (prevTime && time - prevTime === 86400000) {
        current += 1;
      } else {
        current = 1;
      }
      prevTime = time;
      best = Math.max(best, current);
    }

    return best;
  })();

  const formatNumber = (n: number) => n.toLocaleString('en-US');

  const formatCompact = (n: number) => {
    if (n >= 1000000) {
      return `${(n / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
    }
    if (n >= 1000) {
      const value = n / 1000;
      return `${value >= 100 ? Math.round(value) : value.toFixed(1).replace(/\.0$/, '')}k`;
    }
    return n.toLocaleString('en-US');
  };

  const currentLevel = getUserLevel(totalSteps);
  const LevelIcon = levelIcons[currentLevel.level];
  const storeTheme = appThemes.find((item) => item.id === theme.id);
  const themeName =
    theme.kind === 'store' && storeTheme
      ? t(storeTheme.nameKey)
      : t(`profile.colors.${theme.id}`);

  const bottomSheetRef = useRef<BottomSheet>(null);
  const [activeField, setActiveField] = useState<FieldType>(null);
  const [failedImageUri, setFailedImageUri] = useState<string | null>(null);

  const canShowUserImage = Boolean(user.image && failedImageUri !== user.image);

  // نسخ الصورة المختارة إلى مجلد دائم داخل التطبيق حتى لا تختفي بعد تنظيف الكاش
  const handlePickImage = async () => {
  const permissionResult =
    await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (!permissionResult.granted) {
    showCustomModal({
      title: t('profile.requiredPermission'),
      message: t('profile.photoPermissionMessage'),
    });
    return;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  });

  if (!result.canceled && result.assets[0]?.uri) {
    const tempUri = result.assets[0].uri;

    try {
      const avatarsDir = new Directory(Paths.document, 'avatars');
      avatarsDir.create({ idempotent: true, intermediates: true });

      // حذف أي نسخة سابقة بأي امتداد لتجنب تراكم الملفات
      for (const item of avatarsDir.list()) {
        if (item.name.startsWith('profile-avatar.')) {
          item.delete();
        }
      }

      const ext = tempUri.split('.').pop()?.split('?')[0] || 'jpg';
      const destFile = new File(avatarsDir, `profile-avatar.${ext}`);
      const sourceFile = new File(tempUri);
      sourceFile.copy(destFile);

      setFailedImageUri(null);
      updateUser({ image: `${destFile.uri}?v=${Date.now()}` });
    } catch (error) {
      console.error('Failed to persist profile image:', error);
      showCustomModal({
        title: t('profile.photoErrorTitle'),
        message: t('profile.photoErrorMessage'),
      });
    }
  }
};

  const openEditModal = (field: FieldType) => {
    setActiveField(field);
    bottomSheetRef.current?.expand();
  };

  const handleLanguageChange = async (language: AppLanguage) => {
    await changeLanguage(language);
    languageSheetRef.current?.close();
  };

  const waterSettings: {
    field: Exclude<FieldType, null>;
    label: string;
    value: string;
  }[] = [
    {
      field: 'waterGoalCups',
      label: t('water.settings.goal'),
      value: `${user.waterGoalCups} ${t('water.cups')}`,
    },
    {
      field: 'waterReminderStart',
      label: t('water.settings.start'),
      value: user.waterReminderStart,
    },
    {
      field: 'waterReminderEnd',
      label: t('water.settings.end'),
      value: user.waterReminderEnd,
    },
    {
      field: 'waterReminderInterval',
      label: t('water.settings.interval'),
      value: `${user.waterReminderInterval} ${t('water.minutes')}`,
    },
  ];

  return (
    <SafeAreaView className="flex-1">
      <ScrollView className="flex-1 p-4">
        {/* 1. شريط خلفية البروفايل + الصورة والاسم والمستوى */}
        <View className="items-center my-5">
          <View className="w-full">
            <LinearGradient
              colors={banner.bannerGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              className="h-32 w-full rounded-3xl"
            />

            <View className="items-center">
              <View className="relative">
                <View className="w-24 h-24 rounded-full justify-center items-center">
                  <View className="w-full h-full rounded-full overflow-hidden justify-center items-center">
                    {canShowUserImage ? (
                      <Image
                        source={{ uri: user.image }}
                        className="w-full h-full"
                        resizeMode="cover"
                        onError={() => setFailedImageUri(user.image ?? null)}
                      />
                    ) : (
                      <User color={accent} size={44} />
                    )}
                  </View>
                </View>
                <TouchableOpacity
                  onPress={handlePickImage}
                  activeOpacity={0.8}
                  style={{ backgroundColor: accent }}
                  className="absolute bottom-1 -right-1 p-1.5 rounded-full border-2 z-10"
                >
                  <Camera color="#FFFFFF" size={14} />
                </TouchableOpacity>
              </View>
            </View>

            <AppText
              className="text-xl font-bold mt-3 text-center"
              style={{ color: text }}
            >
              {user.name}
            </AppText>
            <View className={`${rowDirection} items-center gap-1 mt-1 justify-center`}>
              <LevelIcon color={accent} size={18} />
              <AppText
                className="text-xs font-semibold"
                style={{ color: subText }}
              >
                {t('profile.level')} {currentLevel.level} • {t(currentLevel.titleKey)}
              </AppText>
            </View>
          </View>
        </View>

        {/* 2. كارت الإحصائيات */}
        <View
          className="rounded-3xl border overflow-hidden mb-6"
          style={{ backgroundColor: card, borderColor: border }}
        >
          <View className={`${rowDirection} p-4 justify-between`}>
            <View className="items-center flex-1">
              <AppText style={{ color: accent }} className="text-base font-bold">
                {formatCompact(totalSteps)}
              </AppText>
              <AppText className="text-[10px] mt-1" style={{ color: subText }}>
                {t('profile.totalSteps')}
              </AppText>
            </View>
            <View
              className="w-[1px] h-full"
              style={{ backgroundColor: border }}
            />
            <View className="items-center flex-1">
              <AppText style={{ color: accent }} className="text-base font-bold">
                {formatNumber(bestStreak)}{' '}
                {bestStreak === 1 ? t('profile.day') : t('profile.days')}
              </AppText>
              <AppText className="text-[10px] mt-1" style={{ color: subText }}>
                {t('profile.bestStreak')}
              </AppText>
            </View>
            <View
              className="w-[1px] h-full"
              style={{ backgroundColor: border }}
            />
            <View className="items-center flex-1">
              <AppText style={{ color: accent }} className="text-base font-bold">
                {formatCompact(totalCalories)}
              </AppText>
              <AppText className="text-[10px] mt-1" style={{ color: subText }}>
                {t('profile.calories')}
              </AppText>
            </View>
          </View>
        </View>

        {/* 5. المتجر والربح */}
        <AppText
          className={`text-xs font-bold ${textAlignment} mb-2 ${isArabic ? 'pr-1' : 'pl-1'}`}
          style={{ color: subText }}
        >
          {t('profile.storeAndEarn')}
        </AppText>
        <View
          className="rounded-3xl border overflow-hidden mb-6"
          style={{ backgroundColor: card, borderColor: border }}
        >
          <TouchableOpacity
            onPress={() => router.push('/store' as Href)}
            activeOpacity={0.8}
            className={`${rowDirection} justify-between items-center p-4`}
          >
            <View className={`${rowDirection} items-center gap-3`}>
              <View
                className="w-9 h-9 rounded-full justify-center items-center"
                style={{ backgroundColor: bg }}
              >
                <Store color={accent} size={18} />
              </View>
              <View>
                <AppText
                  className={`text-sm font-bold ${textAlignment}`}
                  style={{ color: text }}
                >
                  {t('profile.store')}
                </AppText>
                <View className={`${rowDirection} items-center gap-1 mt-1`}>
                  <Coins color={accent} size={12} />
                  <AppText style={{ color: accent }} className="text-xs font-bold">
                    {formatNumber(totalCoins)} {t('home.coins')}
                  </AppText>
                </View>
              </View>
            </View>
            <ChevronLeft color="#94A3B8" size={18} style={isArabic ? undefined : { transform: [{ scaleX: -1 }] }} />
          </TouchableOpacity>
        </View>

        {/* 6. قسم البيانات الشخصية والبدنية */}
        <AppText
          className={`text-xs font-bold ${textAlignment} mb-2 ${isArabic ? 'pr-1' : 'pl-1'}`}
          style={{ color: subText }}
        >
          {t('profile.personalData')}
        </AppText>
        <View
          className="rounded-3xl border overflow-hidden mb-6"
          style={{ backgroundColor: card, borderColor: border }}
        >
          <TouchableOpacity
            onPress={() => openEditModal('name')}
            className={`${rowDirection} justify-between items-center p-4 border-b`}
            style={{ borderBottomColor: border }}
          >
            <View className={`${rowDirection} items-center gap-3`}>
              <View
                className="w-9 h-9 rounded-full justify-center items-center"
                style={{ backgroundColor: bg }}
              >
                <User color={accent} size={18} />
              </View>
              <View>
                <AppText
                  className={`text-sm font-bold ${textAlignment}`}
                  style={{ color: text }}
                >
                  {t('profile.name')}
                </AppText>
                <AppText className={`text-xs ${textAlignment}`} style={{ color: subText }}>
                  {user.name}
                </AppText>
              </View>
            </View>
            <ChevronLeft color="#94A3B8" size={18} style={isArabic ? undefined : { transform: [{ scaleX: -1 }] }} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => openEditModal('gender')}
            className={`${rowDirection} justify-between items-center p-4 border-b`}
            style={{ borderBottomColor: border }}
          >
            <View className={`${rowDirection} items-center gap-3`}>
              <View
                className="w-9 h-9 rounded-full justify-center items-center"
                style={{ backgroundColor: bg }}
              >
                <BadgeInfo color={accent} size={18} />
              </View>
              <View>
                <AppText
                  className={`text-sm font-bold ${textAlignment}`}
                  style={{ color: text }}
                >
                  {t('profile.gender')}
                </AppText>
                <AppText className={`text-xs ${textAlignment}`} style={{ color: subText }}>
                  {t(`profile.${user.gender}`)}
                </AppText>
              </View>
            </View>
            <ChevronLeft color="#94A3B8" size={18} style={isArabic ? undefined : { transform: [{ scaleX: -1 }] }} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => openEditModal('weight')}
            className={`${rowDirection} justify-between items-center p-4 border-b`}
            style={{ borderBottomColor: border }}
          >
            <View className={`${rowDirection} items-center gap-3`}>
              <View
                className="w-9 h-9 rounded-full justify-center items-center"
                style={{ backgroundColor: bg }}
              >
                <Weight color={accent} size={18} />
              </View>
              <View>
                <AppText
                  className={`text-sm font-bold ${textAlignment}`}
                  style={{ color: text }}
                >
                  {t('profile.weight')}
                </AppText>
                <AppText className={`text-xs ${textAlignment}`} style={{ color: subText }}>
                  {user.weight} {t('home.weightKg')}
                </AppText>
              </View>
            </View>
            <ChevronLeft color="#94A3B8" size={18} style={isArabic ? undefined : { transform: [{ scaleX: -1 }] }} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => openEditModal('height')}
            className={`${rowDirection} justify-between items-center p-4 border-b`}
            style={{ borderBottomColor: border }}
          >
            <View className={`${rowDirection} items-center gap-3`}>
              <View
                className="w-9 h-9 rounded-full justify-center items-center"
                style={{ backgroundColor: bg }}
              >
                <Ruler color={accent} size={18} />
              </View>
              <View>
                <AppText
                  className={`text-sm font-bold ${textAlignment}`}
                  style={{ color: text }}
                >
                  {t('profile.height')}
                </AppText>
                <AppText className={`text-xs ${textAlignment}`} style={{ color: subText }}>
                  {user.height} {t('home.heightCm')}
                </AppText>
              </View>
            </View>
            <ChevronLeft color="#94A3B8" size={18} style={isArabic ? undefined : { transform: [{ scaleX: -1 }] }} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => openEditModal('dailyGoal')}
            className={`${rowDirection} justify-between items-center p-4`}
          >
            <View className={`${rowDirection} items-center gap-3`}>
              <View
                className="w-9 h-9 rounded-full justify-center items-center"
                style={{ backgroundColor: bg }}
              >
                <Target color={accent} size={18} />
              </View>
              <View>
                <AppText
                  className={`text-sm font-bold ${textAlignment}`}
                  style={{ color: text }}
                >
                  {t('profile.dailyGoal')}
                </AppText>
                <AppText className={`text-xs ${textAlignment}`} style={{ color: subText }}>
                  {user.dailyGoal?.toLocaleString('en-US')} {t('home.stepsPerDay')}
                </AppText>
              </View>
            </View>
            <ChevronLeft color="#94A3B8" size={18} style={isArabic ? undefined : { transform: [{ scaleX: -1 }] }} />
          </TouchableOpacity>
        </View>

        {/* 7. إعدادات اللغة والمظهر والتنبيهات */}
        <AppText
          className={`text-xs font-bold ${textAlignment} mb-2 ${isArabic ? 'pr-1' : 'pl-1'}`}
          style={{ color: subText }}
        >
          {t('profile.settings')}
        </AppText>
        <View
          className="rounded-3xl border overflow-hidden mb-10"
          style={{ backgroundColor: card, borderColor: border }}
        >
          <TouchableOpacity
            onPress={() => languageSheetRef.current?.expand()}
            activeOpacity={0.8}
            className={`${rowDirection} items-center justify-between p-4 border-b`}
            style={{ borderBottomColor: border }}
          >
            <View className={`${rowDirection} items-center gap-3`}>
              <View
                className="w-9 h-9 rounded-full justify-center items-center"
                style={{ backgroundColor: bg }}
              >
                <Languages color={accent} size={18} />
              </View>
              <View>
                <AppText className={`text-sm font-bold ${textAlignment}`} style={{ color: text }}>
                  {t('profile.language')}
                </AppText>
                <AppText className={`text-xs ${textAlignment}`} style={{ color: subText }}>
                  {isArabic ? t('profile.arabic') : t('profile.english')}
                </AppText>
              </View>
            </View>
            <ChevronLeft
              color="#94A3B8"
              size={18}
              style={isArabic ? undefined : { transform: [{ scaleX: -1 }] }}
            />
          </TouchableOpacity>

          <View
            className={`${rowDirection} items-center justify-between p-4 border-b`}
            style={{ borderBottomColor: border }}
          >
            <View className={`${rowDirection} items-center gap-3`}>
              <View
                className="w-9 h-9 rounded-full justify-center items-center"
                style={{ backgroundColor: bg }}
              >
                {isDark ? <Moon color={accent} size={18} /> : <Sun color={accent} size={18} />}
              </View>
              <View>
                <AppText className={`text-sm font-bold ${textAlignment}`} style={{ color: text }}>
                  {t('profile.darkMode')}
                </AppText>
                <AppText className={`text-xs ${textAlignment}`} style={{ color: subText }}>
                  {isDark ? t('profile.enabled') : t('profile.disabled')}
                </AppText>
              </View>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: '#CBD5E1', true: accent }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View className="p-4 border-b" style={{ borderBottomColor: border }}>
            <View className={`${rowDirection} items-center gap-3 mb-3`}>
              <View
                className="w-9 h-9 rounded-full justify-center items-center"
                style={{ backgroundColor: bg }}
              >
                <Palette color={accent} size={18} />
              </View>
              <AppText className={`text-sm font-bold ${textAlignment}`} style={{ color: text }}>
                {themeName}
              </AppText>
            </View>
            <View className={`${rowDirection} justify-around items-center pt-1`}>
              {(Object.keys(colorPalettes) as AccentColor[]).map((key) => {
                const palette = colorPalettes[key];
                const isSelected = theme.kind === 'profile' && theme.id === key;

                return (
                  <TouchableOpacity
                    key={key}
                    onPress={() => selectProfileTheme(key)}
                    activeOpacity={0.8}
                    style={{ backgroundColor: palette.primary }}
                    className={`w-10 h-10 rounded-full justify-center items-center ${
                      isSelected
                        ? 'ring-2 ring-offset-2 ring-slate-400 scale-110'
                        : 'opacity-80'
                    }`}
                  >
                    {isSelected && <Check color="#FFFFFF" size={16} strokeWidth={3} />}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View className={`${rowDirection} items-center justify-between p-4 border-b`} style={{ borderBottomColor: border }}>
            <View className={`${rowDirection} items-center gap-3`}>
              <View
                className="w-9 h-9 rounded-full justify-center items-center"
                style={{ backgroundColor: bg }}
              >
                <Bell color={accent} size={18} />
              </View>
              <View>
                <AppText
                  className={`text-sm font-bold ${textAlignment}`}
                  style={{ color: text }}
                >
                  {t('profile.notifications')}
                </AppText>
                <AppText className={`text-xs ${textAlignment}`} style={{ color: subText }}>
                  {notificationsEnabled ? t('profile.enabled') : t('profile.disabled')}
                </AppText>
              </View>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              trackColor={{ false: '#CBD5E1', true: accent }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        <AppText
          className={`text-xs font-bold ${textAlignment} mb-2 ${isArabic ? 'pr-1' : 'pl-1'}`}
          style={{ color: subText }}
        >
          {t('water.settings.title')}
        </AppText>
        <View
          className="rounded-3xl border overflow-hidden mb-10"
          style={{ backgroundColor: card, borderColor: border }}
        >
          <View
            className={`${rowDirection} items-center justify-between p-4 border-b`}
            style={{ borderBottomColor: border }}
          >
            <View className={`${rowDirection} items-center gap-3`}>
              <View
                className="w-9 h-9 rounded-full justify-center items-center"
                style={{ backgroundColor: bg }}
              >
                <Droplets color={accent} size={18} />
              </View>
              <View>
                <AppText className={`text-sm font-bold ${textAlignment}`} style={{ color: text }}>
                  {t('water.settings.reminders')}
                </AppText>
                <AppText className={`text-xs ${textAlignment}`} style={{ color: subText }}>
                  {user.waterNotificationsEnabled ? t('profile.enabled') : t('profile.disabled')}
                </AppText>
              </View>
            </View>
            <Switch
              value={user.waterNotificationsEnabled}
              onValueChange={(enabled) =>
                updateUser({ waterNotificationsEnabled: enabled })
              }
              trackColor={{ false: '#CBD5E1', true: accent }}
              thumbColor="#FFFFFF"
            />
          </View>
          {waterSettings.map(({ field, label, value }, index) => (
            <TouchableOpacity
              key={field}
              onPress={() => openEditModal(field)}
              activeOpacity={0.8}
              className={`${rowDirection} items-center justify-between p-4 ${
                index < waterSettings.length - 1 ? 'border-b' : ''
              }`}
              style={
                index < waterSettings.length - 1
                  ? { borderBottomColor: border }
                  : undefined
              }
            >
              <AppText className={`text-sm font-bold ${textAlignment}`} style={{ color: text }}>
                {label}
              </AppText>
              <View className={`${rowDirection} items-center gap-2`}>
                <AppText className={`text-xs ${textAlignment}`} style={{ color: subText }}>
                  {value}
                </AppText>
                <ChevronLeft
                  color="#94A3B8"
                  size={18}
                  style={isArabic ? undefined : { transform: [{ scaleX: -1 }] }}
                />
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <AppText
          className={`text-xs font-bold ${textAlignment} mb-2 ${isArabic ? 'pr-1' : 'pl-1'}`}
          style={{ color: subText }}
        >
          {t('profile.supportDeveloper')}
        </AppText>
        <View
          className="rounded-3xl border overflow-hidden mb-10"
          style={{ backgroundColor: card, borderColor: border }}
        >
          <View className={`${rowDirection} items-center justify-between p-4`}>
            <View className={`${rowDirection} items-center gap-3`}>
              <View
                className="w-9 h-9 rounded-full justify-center items-center"
                style={{ backgroundColor: bg }}
              >
                <Coffee color={accent} size={18} />
              </View>
              <AppText
                className={`text-sm font-bold ${textAlignment}`}
                style={{ color: text }}
              >
                {t('profile.buyDeveloperCoffee')}
              </AppText>
            </View>
            <AppText className="text-xs font-semibold" style={{ color: subText }}>
              {t('profile.comingSoon')}
            </AppText>
          </View>
        </View>
      </ScrollView>

      <EditProfileModal
        ref={bottomSheetRef}
        activeField={activeField}
        onClose={() => setActiveField(null)}
      />
      <BottomSheet
        ref={languageSheetRef}
        index={-1}
        snapPoints={['25%']}
        enablePanDownToClose
        backdropComponent={(props: BottomSheetBackdropProps) => (
          <BottomSheetBackdrop
            {...props}
            disappearsOnIndex={-1}
            appearsOnIndex={0}
            pressBehavior="close"
            opacity={0.5}
          />
        )}
        backgroundStyle={{ backgroundColor: card }}
        handleIndicatorStyle={{ backgroundColor: isDark ? '#8B949E' : '#94A3B8' }}
      >
        <BottomSheetView className="p-5">
          <AppText className="text-xl font-bold text-center" style={{ color: text }}>
            {t('profile.language')}
          </AppText>
          <View className={`${rowDirection} gap-3 mt-3`}>
            {(['ar', 'en'] as const).map((language) => {
              const isSelected = language === (isArabic ? 'ar' : 'en');
              return (
                <TouchableOpacity
                  key={language}
                  onPress={() => void handleLanguageChange(language)}
                  activeOpacity={0.8}
                  className="flex-1 items-center rounded-2xl p-4 border"
                  style={{
                    backgroundColor: isSelected ? `${accent}20` : bg,
                    borderColor: isSelected ? accent : border,
                  }}
                >
                  <AppText className="text-center font-bold" style={{ color: text }}>
                    {language === 'ar'
                      ? t('profile.arabic')
                      : t('profile.english')}
                  </AppText>
                </TouchableOpacity>
              );
            })}
          </View>
        </BottomSheetView>
      </BottomSheet>
    </SafeAreaView>
  );
};

export default Profile;