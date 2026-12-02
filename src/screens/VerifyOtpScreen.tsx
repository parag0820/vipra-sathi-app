import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import CustomInput from '../components/CustomInput';
import CustomButton from '../components/CustomButton';
import { AppNotify } from '../utils/appNotify';
import { useAuth } from '../context/AuthContext';
import { generateMongoObjectId } from '../utils/objectId';

const BG_COLOR = '#FDF0E6';

const VerifyOtpScreen = ({ route, navigation }: any) => {
  const mobile = route.params?.mobile || '';
  const [otp, setOtp] = useState('');
  const [verifying, setVerifying] = useState(false);
  const { login } = useAuth();

  const handleVerify = async () => {
    if (!otp || otp.length < 1) {
      AppNotify.show({ type: 'error', text1: 'Validation Error', text2: 'Please enter the OTP' });
      return;
    }

    setVerifying(true);
    
    // Simulate network request - accept any OTP
    setTimeout(async () => {
      setVerifying(false);
      AppNotify.show({ type: 'success', text1: 'Verified', text2: 'OTP verified successfully' });
      
      const mockUid = generateMongoObjectId();
      await login({
        id: mockUid,
        mobileNumber: mobile,
        fullName: 'User',
        displayName: 'User',
        email: '',
        role: 'user',
      });
    }, 1000);
  };

  const handleResend = () => {
    AppNotify.show({ type: 'success', text1: 'OTP Resent', text2: `A new OTP has been sent to ${mobile}.` });
  }

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Verify OTP</Text>
          <Text style={styles.subtitle}>Enter the code sent to +91 {mobile}</Text>
        </View>

        <CustomInput
          label="One Time Password (OTP)"
          placeholder="Enter OTP (e.g., 1234)"
          keyboardType="number-pad"
          value={otp}
          onChangeText={setOtp}
          maxLength={6}
        />

        <CustomButton
          title="Verify & Login"
          onPress={handleVerify}
          loading={verifying}
          style={styles.button}
        />

        <View style={styles.footer}>
          <Text style={styles.footerText}>Didn't receive code? </Text>
          <TouchableOpacity onPress={handleResend}>
            <Text style={styles.footerLink}>Resend</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG_COLOR,
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  header: {
    marginBottom: 40,
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1E293B',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  button: {
    marginTop: 24,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 32,
  },
  footerText: {
    color: '#6B7280',
    fontSize: 12.5,
  },
  footerLink: {
    color: '#C75B12',
    fontSize: 12.5,
    fontWeight: 'bold',
  },
});

export default VerifyOtpScreen;
