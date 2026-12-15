import React from 'react';
import { ActivityIndicator, View, Text } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons as Icon } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import LoginScreen from '../screens/LoginScreen';
import VerifyOtpScreen from '../screens/VerifyOtpScreen';
import OnboardingScreen from '../screens/OnboardingScreen';

import HomeScreen from '../screens/HomeScreen';
import CalendarScreen from '../screens/CalendarScreen';
import ProfileScreen from '../screens/ProfileScreen';
import PersonalBrandingScreen from '../screens/PersonalBrandingScreen';
import LibraryHubScreen from '../screens/LibraryHubScreen';
import PoojaLibraryScreen from '../screens/PoojaLibraryScreen';
import PoojaDetailScreen from '../screens/PoojaDetailScreen';
import MenuScreen from '../screens/MenuScreen';
import KundaliScreen from '../screens/KundaliScreen';
import KundaliMatchingFormScreen from '../screens/KundaliMatchingFormScreen';
import KundaliMatchingResultScreen from '../screens/KundaliMatchingResultScreen';
import KundaliGeneratedScreen from '../screens/KundaliGeneratedScreen';
import PanchangScreen from '../screens/PanchangScreen';
import MuhurtScreen from '../screens/MuhurtScreen';
import SamagriScreen from '../screens/SamagriScreen';
import HawanScreen from '../screens/HawanScreen';
import HawanDetailScreen from '../screens/HawanDetailScreen';
import type { HawanContentItem } from '../types/hawan';
import SacredSectionScreen from '../screens/SacredSectionScreen';
import MandalamScreen from '../screens/MandalamScreen';
import SacredDetailScreen from '../screens/SacredDetailScreen';
import type {
  MandalamItem,
  SacredContentItem,
  SacredSectionKey,
} from '../types/poojaAdditions';
import StotramLibraryScreen from '../screens/StotramLibraryScreen';
import StotramDetailScreen from '../screens/StotramDetailScreen';
import AartiLibraryScreen from '../screens/AartiLibraryScreen';
import AartiDetailScreen from '../screens/AartiDetailScreen';
import CommunityScreen from '../screens/CommunityScreen';
import PostDetailScreen from '../screens/PostDetailScreen';
import HelpCenterScreen from '../screens/HelpCenterScreen';
import CreateTicketScreen from '../screens/CreateTicketScreen';
import SubscriptionScreen from '../screens/SubscriptionScreen';
import DakshinaCalculatorScreen from '../screens/DakshinaCalculatorScreen';
import HistoryScreen from '../screens/HistoryScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import SubscriptionReminderModal from '../components/SubscriptionReminderModal';
import YajmanListScreen from '../screens/YajmanListScreen';
import YajmanFormScreen from '../screens/YajmanFormScreen';
import YajmanDetailScreen from '../screens/YajmanDetailScreen';
import { Yajman } from '../types/yajman';
import AccountManagerDashboardScreen from '../screens/AccountManagerDashboardScreen';
import AccountHistoryScreen from '../screens/AccountHistoryScreen';
import EarningEntryScreen from '../screens/EarningEntryScreen';
import ExpenseEntryScreen from '../screens/ExpenseEntryScreen';

export type RootStackParamList = {
  Auth: undefined;
  MainTabs: undefined;
  Onboarding: undefined;
  PoojaLibrary: undefined;
  PoojaDetail: { poojaId: string };
  Kundali: undefined;
  KundaliMatchingForm: undefined;
  KundaliMatchingResult?: {
    brideDetails?: {
      name?: string;
      dob?: string;
      tob?: string;
      place?: string;
    };
    groomDetails?: {
      name?: string;
      dob?: string;
      tob?: string;
      place?: string;
    };
  } | undefined;
  KundaliGenerated: {
    name: string;
    dob: string;
    tob: string;
    place: string;
    gender?: string;
  };
  Panchang: undefined;
  DakshinaCalculator: undefined;
  Muhurt: undefined;
  Samagri: undefined;
  Hawan: undefined;
  HawanDetail: { contentId: string; contentItem?: HawanContentItem };
  SacredSection: { section: SacredSectionKey };
  Mandalam: undefined;
  SacredDetail: {
    kind: SacredSectionKey | 'mandalam';
    id: string;
    item?: SacredContentItem;
    mandalamItem?: MandalamItem;
  };
  StotramLibrary: undefined;
  StotramDetail: { stotramId: string };
  AartiLibrary: undefined;
  AartiDetail: { aartiId: string };
  PostDetail: { postId: string };
  HelpCenter: undefined;
  CreateTicket: undefined;
  Subscription: undefined;
  Community: undefined;
  History: undefined;
  Notifications: undefined;
  Profile: undefined;
  PersonalBranding: undefined;
  YajmanList: undefined;
  YajmanForm: { yajman?: Yajman }; // Optional for edit mode
  YajmanDetail: { yajman: Yajman };
  AccountManagerDashboard: undefined;
  AccountHistory: undefined;
  EarningEntry: { defaultCategory?: string };
  ExpenseEntry: { defaultCategory?: string };
};

export type AuthStackParamList = {
  Login: undefined;
  VerifyOtp: { mobile: string; sessionId: string };
};

export type MainTabParamList = {
  Home: undefined;
  Library: undefined;
  Calendar: undefined;
  DakshinaCalculator: undefined;
  Menu: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const AuthNavigator = () => (
  <AuthStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
    <AuthStack.Screen name="Login" component={LoginScreen} />
    <AuthStack.Screen name="VerifyOtp" component={VerifyOtpScreen} />
  </AuthStack.Navigator>
);

const MainTabNavigator = () => {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const PRIMARY_MAROON = '#8B1D1D';

  return (
    <>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          // eslint-disable-next-line react/no-unstable-nested-components
          tabBarIcon: ({ focused, color, size }) => {
            let iconName = '';
            if (route.name === 'Home') iconName = focused ? 'home' : 'home-outline';
            else if (route.name === 'Library') iconName = focused ? 'flower' : 'flower-outline';
            else if (route.name === 'Calendar') iconName = focused ? 'calendar' : 'calendar-outline';
            else if (route.name === 'DakshinaCalculator') iconName = focused ? 'calculator' : 'calculator-outline';
            else if (route.name === 'Menu') iconName = focused ? 'menu' : 'menu-outline';

            return <Icon name={iconName as any} size={20} color={color} />;
          },
          tabBarActiveTintColor: PRIMARY_MAROON,
          tabBarInactiveTintColor: isDark ? '#9CA3AF' : '#6B7280',
          tabBarStyle: {
            backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF',
            borderTopColor: isDark ? '#2D2D2D' : '#E5E7EB',
            borderTopWidth: 1,
            paddingTop: 4,
            paddingBottom: insets.bottom > 0 ? 6 : 3,
            height: insets.bottom > 0 ? 54 : 48,
            elevation: 0,
            shadowColor: 'transparent',
            shadowOpacity: 0,
            shadowRadius: 0,
          },
          // eslint-disable-next-line react/no-unstable-nested-components
          tabBarLabel: ({ focused, children }) => (
            <View style={{ alignItems: 'center', justifyContent: 'center' }}>
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: focused ? '700' : '500',
                  color: focused ? PRIMARY_MAROON : isDark ? '#9CA3AF' : '#6B7280',
                  marginTop: 1,
                }}
              >
                {children}
              </Text>
              <View
                style={{
                  width: 16,
                  height: 2,
                  backgroundColor: focused ? PRIMARY_MAROON : 'transparent',
                  borderRadius: 1,
                  marginTop: 1,
                }}
              />
            </View>
          ),
        })}
      >
        <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarLabel: t('tabs.home', 'Home') }} />
        <Tab.Screen name="Library" component={LibraryHubScreen} options={{ tabBarLabel: t('tabs.pooja', 'Pooja') }} />
        <Tab.Screen name="Calendar" component={CalendarScreen} options={{ tabBarLabel: t('tabs.calendar', 'Calendar') }} />
        <Tab.Screen name="DakshinaCalculator" component={DakshinaCalculatorScreen} options={{ tabBarLabel: t('tabs.calculator', 'Calculator') }} />
        <Tab.Screen name="Menu" component={MenuScreen} options={{ tabBarLabel: t('tabs.menu', 'Menu') }} />
      </Tab.Navigator>
      <SubscriptionReminderModal />
    </>
  );
};

const AppNavigator = () => {
  const { isAuthenticated, isGuest, isLoading, hasSeenOnboarding } = useAuth();
  const { colors } = useTheme();

  if (isLoading) {
    return (
      // eslint-disable-next-line react-native/no-inline-styles
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      {isAuthenticated || isGuest ? (
        <>
          <Stack.Screen name="MainTabs" component={MainTabNavigator} />
          <Stack.Screen name="PoojaLibrary" component={PoojaLibraryScreen} />
          <Stack.Screen name="PoojaDetail" component={PoojaDetailScreen} options={{ presentation: 'card' }} />
          <Stack.Screen name="Kundali" component={KundaliScreen} />
          <Stack.Screen name="KundaliMatchingForm" component={KundaliMatchingFormScreen} />
          <Stack.Screen name="KundaliMatchingResult" component={KundaliMatchingResultScreen} />
          <Stack.Screen name="KundaliGenerated" component={KundaliGeneratedScreen} />
          <Stack.Screen name="Panchang" component={PanchangScreen} />
          <Stack.Screen name="DakshinaCalculator" component={DakshinaCalculatorScreen} />
          <Stack.Screen name="Muhurt" component={MuhurtScreen} />
          <Stack.Screen name="Samagri" component={SamagriScreen} />
          <Stack.Screen name="Hawan" component={HawanScreen} />
          <Stack.Screen
            name="HawanDetail"
            component={HawanDetailScreen}
            options={{ presentation: 'card' }}
          />
          <Stack.Screen name="SacredSection" component={SacredSectionScreen} />
          <Stack.Screen name="Mandalam" component={MandalamScreen} />
          <Stack.Screen
            name="SacredDetail"
            component={SacredDetailScreen}
            options={{ presentation: 'card' }}
          />
          <Stack.Screen name="StotramLibrary" component={StotramLibraryScreen} />
          <Stack.Screen name="StotramDetail" component={StotramDetailScreen} options={{ presentation: 'card' }} />
          <Stack.Screen name="AartiLibrary" component={AartiLibraryScreen} />
          <Stack.Screen name="AartiDetail" component={AartiDetailScreen} options={{ presentation: 'card' }} />
          <Stack.Screen name="HelpCenter" component={HelpCenterScreen} />
          <Stack.Screen name="CreateTicket" component={CreateTicketScreen} options={{ presentation: 'modal' }} />
          <Stack.Screen name="Subscription" component={SubscriptionScreen} />
          <Stack.Screen name="Community" component={CommunityScreen} />
          <Stack.Screen name="History" component={HistoryScreen} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} />
          <Stack.Screen name="PostDetail" component={PostDetailScreen} />
          <Stack.Screen name="Profile" component={ProfileScreen} />
          <Stack.Screen name="PersonalBranding" component={PersonalBrandingScreen} />
          <Stack.Screen name="YajmanList" component={YajmanListScreen} />
          <Stack.Screen name="YajmanForm" component={YajmanFormScreen} options={{ presentation: 'modal' }} />
          <Stack.Screen name="YajmanDetail" component={YajmanDetailScreen} />
          <Stack.Screen name="AccountManagerDashboard" component={AccountManagerDashboardScreen} />
          <Stack.Screen name="AccountHistory" component={AccountHistoryScreen} />
          <Stack.Screen name="EarningEntry" component={EarningEntryScreen} options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="ExpenseEntry" component={ExpenseEntryScreen} options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        </>
      ) : !hasSeenOnboarding ? (
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      ) : (
        <Stack.Screen name="Auth" component={AuthNavigator} />
      )}
    </Stack.Navigator>
  );
};

export default AppNavigator;
