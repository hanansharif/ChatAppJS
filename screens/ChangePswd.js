import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getAuth, updatePassword, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage'; // Import AsyncStorage

const ChangePasswordScreen = ({ navigation }) => {
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmNewPassword, setConfirmNewPassword] = useState('');
    const [currentPasswordVisible, setCurrentPasswordVisible] = useState(false);
    const [newPasswordVisible, setNewPasswordVisible] = useState(false);
    const [confirmNewPasswordVisible, setConfirmNewPasswordVisible] = useState(false);
    const [loading, setLoading] = useState(false);
    const auth = getAuth();

    const handleChangePassword = async () => {
        if (!currentPassword) {
            Alert.alert('Error', 'Please enter your current password.');
            return;
        }
        if (!newPassword) {
            Alert.alert('Error', 'Please enter a new password.');
            return;
        }
        if (!confirmNewPassword) {
            Alert.alert('Error', 'Please confirm your new password.');
            return;
        }
        if (newPassword !== confirmNewPassword) {
            Alert.alert('Error', 'New passwords do not match.');
            return;
        }
        if (newPassword === currentPassword) {
            Alert.alert('Error', 'New password cannot be the same as the old password.');
            return;
        }

        setLoading(true);

        try {
            const user = auth.currentUser;
            if (!user) {
                Alert.alert('Error', 'No user is currently logged in.');
                return;
            }

            // Re-authenticate the user with their current password
            const credential = EmailAuthProvider.credential(user.email, currentPassword);
            await reauthenticateWithCredential(user, credential);

            // Update the password
            await updatePassword(user, newPassword);

            Alert.alert(
                'Password Updated',
                'Your password has been changed successfully.',
                [
                    {
                        text: 'Okay',
                        onPress: () => navigation.goBack(),
                    },
                ]
            );
            setCurrentPassword('');
            setNewPassword('');
            setConfirmNewPassword('');
        } catch (error) {
            let errorMessage = 'Failed to update password.';
            if (error.code === 'auth/wrong-password') {
                errorMessage = 'Incorrect current password.';
            } else if (error.code === 'auth/weak-password') {
                errorMessage = 'The new password is too weak.';
            } else if (error.code === 'auth/requires-recent-login') {
                errorMessage = 'For security reasons, you need to log in again before changing your password.';
                Alert.alert(
                    'Re-authentication Required',
                    errorMessage,
                    [
                        {
                            text: 'Okay',
                            onPress: async () => {
                                // Optionally clear local storage and navigate to login
                                try {
                                    await AsyncStorage.removeItem('user'); // Assuming you save user data under 'user'
                                    navigation.navigate('Login'); // Replace 'Login' with your login screen name
                                } catch (e) {
                                    console.error('Error clearing AsyncStorage:', e);
                                }
                            },
                        },
                    ]
                );
                return;
            }
            Alert.alert('Error', errorMessage);
            console.error('Password update error:', error);
        } finally {
            setLoading(false);
        }
    };

    const togglePasswordVisibility = (setter) => {
        setter(prevState => !prevState);
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.background}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
        >
            <ScrollView
                contentContainerStyle={styles.scrollContainer}
                keyboardShouldPersistTaps="handled"
            >
                <View style={styles.container}>
                    {/* Current Password */}
                    <View style={styles.inputContainer}>
                        <Text style={styles.label}>Current Password</Text>
                        <View style={styles.inputWithIcon}>
                            <TextInput
                                style={styles.input}
                                secureTextEntry={!currentPasswordVisible}
                                value={currentPassword}
                                onChangeText={setCurrentPassword}
                                placeholder="Enter current password"
                                autoCapitalize="none"
                            />
                            <TouchableOpacity onPress={() => togglePasswordVisibility(setCurrentPasswordVisible)}>
                                <Ionicons
                                    name={currentPasswordVisible ? 'eye-outline' : 'eye-off-outline'}
                                    size={24}
                                    color="#aaa"
                                />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* New Password */}
                    <View style={styles.inputContainer}>
                        <Text style={styles.label}>New Password</Text>
                        <View style={styles.inputWithIcon}>
                            <TextInput
                                style={styles.input}
                                secureTextEntry={!newPasswordVisible}
                                value={newPassword}
                                onChangeText={setNewPassword}
                                placeholder="Enter new password"
                                autoCapitalize="none"
                            />
                            <TouchableOpacity onPress={() => togglePasswordVisibility(setNewPasswordVisible)}>
                                <Ionicons
                                    name={newPasswordVisible ? 'eye-outline' : 'eye-off-outline'}
                                    size={24}
                                    color="#aaa"
                                />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Confirm New Password */}
                    <View style={styles.inputContainer}>
                        <Text style={styles.label}>Confirm New Password</Text>
                        <View style={styles.inputWithIcon}>
                            <TextInput
                                style={styles.input}
                                secureTextEntry={!confirmNewPasswordVisible}
                                value={confirmNewPassword}
                                onChangeText={setConfirmNewPassword}
                                placeholder="Confirm new password"
                                autoCapitalize="none"
                            />
                            <TouchableOpacity onPress={() => togglePasswordVisibility(setConfirmNewPasswordVisible)}>
                                <Ionicons
                                    name={confirmNewPasswordVisible ? 'eye-outline' : 'eye-off-outline'}
                                    size={24}
                                    color="#aaa"
                                />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Update Button */}
                    <TouchableOpacity
                        style={[styles.updateButton, loading && styles.disabledButton]}
                        onPress={handleChangePassword}
                        disabled={loading}
                    >
                        <Text style={styles.buttonText}>{loading ? 'Updating...' : 'Change Password'}</Text>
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
        paddingVertical: 20,
        alignItems: 'center',
    },
    container: {
        width: '90%',
        maxWidth: 500,
    },
    inputContainer: {
        paddingVertical: 15,
        paddingHorizontal: 20,
        backgroundColor: 'white',
        marginBottom: 15,
        borderRadius: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 1,
    },
    label: {
        fontSize: 16,
        color: '#666',
        marginBottom: 8,
    },
    inputWithIcon: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottomWidth: 1,
        borderColor: '#ccc',
        paddingVertical: 8,
    },
    input: {
        fontSize: 18,
        color: '#333',
        flex: 1,
        paddingRight: 10,
    },
    updateButton: {
        backgroundColor: '#007bff',
        paddingVertical: 15,
        borderRadius: 10,
        width: '100%',
        alignItems: 'center',
        marginTop: 30,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 2,
    },
    disabledButton: {
        backgroundColor: '#cccccc',
    },
    buttonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
});

export default ChangePasswordScreen;