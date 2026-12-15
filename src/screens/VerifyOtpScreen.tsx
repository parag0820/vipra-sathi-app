import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Feather as Icon } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import CustomInput from '../components/CustomInput';
import CustomButton from '../components/CustomButton';
import { AppNotify } from '../utils/appNotify';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/auth';

const BG_COLOR = '#FDF0E6';
const PRIMARY_MAROON = '#8B1D1D';

const VerifyOtpScreen = ({ route, navigation }: any) => {
  const mobile: string = route.params?.mobile || '';
  const initialSessionId: string = route.params?.sessionId || '';

  const insets = useSafeAreaInsets();
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi' || i18n.language?.startsWith('hi');
  const { login } = useAuth();

  const [sessionId, setSessionId] = useState(initialSessionId);
  const [otp, setOtp] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(30);

  // Signup step when /auth/verify-otp returns registrationToken for a new user
  const [registrationToken, setRegistrationToken] = useState('');
  const [fullName, setFullName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const completeAuthLogin = async (resData: any) => {
    const token =
      resData?.token ||
      resData?.data?.token ||
      resData?.accessToken ||
      resData?.data?.accessToken ||
      resData?.user?.token ||
      resData?.data?.user?.token;

    const userObj =
      resData?.user ||
      resData?.data?.user ||
      (resData?.data && (resData.data._id || resData.data.id || resData.data.mobileNumber)
        ? resData.data
        : null) ||
      { mobileNumber: mobile };

    await login(
      {
        ...userObj,
        mobileNumber: userObj?.mobileNumber || mobile,
      },
      token,
    );

    AppNotify.show({
      type: 'success',
      text1: isHi ? 'सत्यापित' : 'Verified',
      text2: isHi ? 'लॉगिन सफल रहा।' : 'OTP verified successfully.',
    });
  };

  const handleVerify = async () => {
    const cleanOtp = otp.trim();
    if (cleanOtp.length < 4) {
      AppNotify.show({
        type: 'error',
        text1: isHi ? 'त्रुटि' : 'Validation Error',
        text2: isHi ? 'कृपया मान्य OTP दर्ज करें' : 'Please enter a valid OTP',
      });
      return;
    }

    if (!sessionId) {
      AppNotify.show({
        type: 'error',
        text1: isHi ? 'सत्र समाप्त' : 'Session Missing',
        text2: isHi ? 'कृपया वापस जाकर पुनः OTP भेजें' : 'Please go back and request OTP again',
      });
      return;
    }

    setVerifying(true);
    try {
      const res = await authApi.verifyOtp(sessionId, cleanOtp);
      const regToken = res?.registrationToken || res?.data?.registrationToken || '';
      const token =
        res?.token ||
        res?.data?.token ||
        res?.accessToken ||
        res?.data?.accessToken;

      if (regToken && !token) {
        setRegistrationToken(regToken);
        AppNotify.show({
          type: 'info',
          text1: isHi ? 'OTP सत्यापित' : 'OTP Verified',
          text2: isHi ? 'आगे बढ़ने के लिए अपना विवरण भरें' : 'Complete your profile to continue',
        });
        return;
      }

      await completeAuthLogin(res);
    } catch (error) {
      console.log('Verify OTP error:', error);
    } finally {
      setVerifying(false);
    }
  };

  const handleCompleteSignup = async () => {
    if (!fullName.trim()) {
      AppNotify.show({
        type: 'error',
        text1: isHi ? 'नाम आवश्यक है' : 'Name Required',
        text2: isHi ? 'कृपया अपना पूरा नाम दर्ज करें' : 'Please enter your full name',
      });
      return;
    }

    setVerifying(true);
    try {
      const res = await authApi.signup({
        registrationToken,
        fullName: fullName.trim(),
        displayName: displayName.trim() || fullName.trim(),
        email: email.trim(),
      });
      await completeAuthLogin(res);
    } catch (error) {
      console.log('Signup error:', error);
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending || !sessionId) return;
    setResending(true);
    try {
      const res = await authApi.resendOtp(sessionId);
      const nextSession = res?.sessionId || res?.data?.sessionId;
      if (nextSession) {
        setSessionId(nextSession);
      }
      setCooldown(30);
      AppNotify.show({
        type: 'success',
        text1: isHi ? 'OTP पुनः भेजा गया' : 'OTP Resent',
        text2: isHi
          ? `+91 ${mobile} पर नया OTP भेजा गया है।`
          : `A new OTP has been sent to +91 ${mobile}.`,
      });
    } catch (error) {
      console.log('Resend OTP error:', error);
    } finally {
      setResending(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top, 16) + 12, paddingBottom: 32 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Icon name="chevron-left" size={24} color={PRIMARY_MAROON} />
        </TouchableOpacity>

        {!registrationToken ? (
          <View style={styles.formWrap}>
            <View style={styles.header}>
              <Text style={styles.title}>
                {isHi ? 'OTP सत्यापन' : 'Verify OTP'}
              </Text>
              <Text style={styles.subtitle}>
                {isHi
                  ? `+91 ${mobile} पर भेजा गया कोड दर्ज करें`
                  : `Enter the verification code sent to +91 ${mobile}`}
              </Text>
            </View>

            <CustomInput
              label={isHi ? 'वन टाइम पासवर्ड (OTP)' : 'One Time Password (OTP)'}
              placeholder={isHi ? 'OTP दर्ज करें' : 'Enter OTP'}
              keyboardType="number-pad"
              value={otp}
              onChangeText={(text) => setOtp(text.replace(/[^0-9]/g, ''))}
              maxLength={6}
            />

            <CustomButton
              title={isHi ? 'सत्यापित करें और लॉगिन करें' : 'Verify & Login'}
              onPress={handleVerify}
              loading={verifying}
              style={styles.button}
            />

            <View style={styles.footer}>
              <Text style={styles.footerText}>
                {isHi ? 'कोड नहीं मिला? ' : "Didn't receive code? "}
              </Text>
              <TouchableOpacity
                onPress={handleResend}
                disabled={cooldown > 0 || resending}
              >
                <Text
                  style={[
                    styles.footerLink,
                    (cooldown > 0 || resending) && { opacity: 0.5 },
                  ]}
                >
                  {cooldown > 0
                    ? isHi
                      ? `पुनः भेजें (${cooldown}s)`
                      : `Resend (${cooldown}s)`
                    : isHi
                    ? 'पुनः भेजें'
                    : 'Resend'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.formWrap}>
            <View style={styles.header}>
              <Text style={styles.title}>
                {isHi ? 'प्रोफ़ाइल पूरी करें' : 'Complete Registration'}
              </Text>
              <Text style={styles.subtitle}>
                {isHi
                  ? 'प्रवेश करने के लिए अपना नाम और ईमेल दर्ज करें'
                  : 'Enter your details to finish setting up your account'}
              </Text>
            </View>

            <CustomInput
              label={isHi ? 'पूरा नाम *' : 'Full Name *'}
              placeholder={isHi ? 'जैसे: पं. राजेश शर्मा' : 'e.g. Pt. Rajesh Sharma'}
              value={fullName}
              onChangeText={setFullName}
            />

            <CustomInput
              label={isHi ? 'प्रदर्शित नाम' : 'Display Name'}
              placeholder={isHi ? 'जैसे: राजेश शर्मा' : 'e.g. Rajesh Sharma'}
              value={displayName}
              onChangeText={setDisplayName}
            />

            <CustomInput
              label={isHi ? 'ईमेल (वैकल्पिक)' : 'Email (Optional)'}
              placeholder="name@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />

            <CustomButton
              title={isHi ? 'पंजीकरण पूरा करें' : 'Complete & Enter App'}
              onPress={handleCompleteSignup}
              loading={verifying}
              style={styles.button}
            />
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG_COLOR,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  backBtn: {
    alignSelf: 'flex-start',
    padding: 4,
    marginBottom: 16,
  },
  formWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  header: {
    marginBottom: 32,
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1E293B',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 13.5,
    color: '#6B7280',
    textAlign: 'center',
  },
  button: {
    marginTop: 20,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 28,
  },
  footerText: {
    color: '#6B7280',
    fontSize: 12.5,
  },
  footerLink: {
    color: PRIMARY_MAROON,
    fontSize: 12.5,
    fontWeight: 'bold',
  },
});

export default VerifyOtpScreen;
