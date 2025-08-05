import React, { useState } from 'react';
import { Alert, View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { PhoneAuthProvider, signInWithCredential } from 'firebase/auth';
import { auth } from '../firebase'; // adjust if needed
import { useRoute, useNavigation } from '@react-navigation/native';

const OTPScreen = () => {
    const [otp, setOtp] = useState('');
    const [code, setCode] = useState('');
    const route = useRoute();
    const navigation = useNavigation();

    const { verificationId, phoneNumber, fullName, bio, profileImage } = route.params;

    const confirmCode = async () => {
        if (verificationId === "TEST_VERIFICATION_ID") {
            // Bypass Firebase auth for testing
            Alert.alert("Success", "Test verification passed!");
            navigation.navigate('ChatTabs'); // Replace with your post-login screen
            return;
        }
        try {
            const credential = PhoneAuthProvider.credential(verificationId, code);
            const result = await signInWithCredential(auth, credential);
            const user = result.user;

            Alert.alert("Success", "Phone number verified.");

            // TODO: Save profile to Firestore if needed
            // navigation.navigate('Home'); or wherever you go next
        } catch (err) {
            Alert.alert("Invalid Code", err.message);
        }
    };


    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : ''}
            style={styles.background}
        >
            <ScrollView
                contentContainerStyle={styles.scrollContainer}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.container}>
                    <Text style={styles.title}>Verify OTP</Text>
                    <Text style={styles.subtitle}>Please enter the verification code sent to your mobile number.</Text>

                    <TextInput
                        style={styles.input}
                        placeholder="Enter OTP"
                        keyboardType="number-pad"
                        value={code}
                        onChangeText={setCode}
                        maxLength={6} // Assuming OTP is 6 digits
                    />

                    <TouchableOpacity style={styles.loginButton}
                        onPress={confirmCode}
                    // onPress={() => {
                    // // In a real app, you would verify the OTP here
                    // console.log('Verifying OTP:', code);
                    // navigation.navigate('ChatTabs');
                    // }}
                    >
                        <Text style={styles.loginButtonText}>Verify OTP</Text>
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => {
                        // Implement resend OTP functionality
                        console.log('Resend OTP pressed');
                        // You might want to disable this button for a certain time
                    }}>
                        <Text style={styles.link}>Resend OTP</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    background: {
        flex: 1,
        backgroundColor: '#f4f4f4',
    },
    scrollContainer: {
        flexGrow: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 20,
    },
    container: {
        backgroundColor: 'white',
        borderRadius: 12,
        padding: 30,
        width: '80%',
        maxWidth: 400,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 5,
        alignItems: 'center',
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        marginBottom: 15,
        color: '#333',
    },
    subtitle: {
        fontSize: 16,
        color: '#666',
        marginBottom: 30,
        textAlign: 'center',
    },
    input: {
        width: '100%',
        height: 55,
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 10,
        paddingHorizontal: 15,
        marginBottom: 20,
        fontSize: 18,
        backgroundColor: '#f9f9f9',
        textAlign: 'center', // Center the OTP input
        letterSpacing: 10, // Add some spacing between digits for better readability
    },
    loginButton: { // Using the same style as the Login button
        backgroundColor: '#007bff',
        paddingVertical: 15,
        borderRadius: 10,
        width: '100%',
        alignItems: 'center',
        marginBottom: 20,
    },
    loginButtonText: { // Using the same style as the Login button text
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
    link: {
        marginTop: 15,
        color: '#007bff',
        fontSize: 16,
    },
});

export default OTPScreen;