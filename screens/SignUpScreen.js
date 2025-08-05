import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Image, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons, Entypo } from '@expo/vector-icons';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebase'; // make sure the path to your firebase config is correct
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../firebase'; // your Firestore instance
import { signUp } from './authService';

const SignUpScreen = ({ navigation, setUser }) => {
    const [fullName, setFullName] = useState('');
    const [email, setemail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [profileImage, setProfileImage] = useState(null);
    const [bio, setBio] = useState('');

    useEffect(() => {
        (async () => {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission Denied', 'Sorry, we need camera roll permissions to upload a profile picture.');
            }
        })();
    }, []);

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [4, 4],
            quality: 1,
        });

        // if (!result.canceled) {
        // }

        if (!result.canceled) {
            const imageSize = result.assets[0].fileSize; // size in bytes
            const maxSize = 10 * 1024 * 1024; // 10MB in bytes

            if (imageSize > maxSize) {
                alert("The selected image exceeds the 10 MB size limit. Please choose a smaller image.");
                return;
            }
            setProfileImage(result.assets[0].uri);
        }
    };

    const isValidEmail = (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    };

    const uploadImageToCloudinary = async (imageUri) => {
        try {
            const data = new FormData();
            data.append('file', {
                uri: imageUri,
                type: 'image/jpeg',
                name: 'profile.jpg',
            });
            data.append('upload_preset', 'ml_default');

            const response = await fetch('https://api.cloudinary.com/v1_1/durt06inx/image/upload', {
                method: 'POST',
                body: data,
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'multipart/form-data',
                },
            });

            const result = await response.json();
            console.log('Cloudinary response:', result);

            if (!response.ok || !result.secure_url) {
                throw new Error(result.error?.message || 'Image upload failed');
            }

            return result.secure_url;
        } catch (error) {
            console.error('Upload Error:', error.message);
            throw error;
        }
    };

    const handleSignUp = async () => {
        console.log('Signing up with:', fullName, email, password, profileImage, bio);

        if (!email || !password) {
            Alert.alert('Error', 'Please enter your email and password.');
            return;
        }

        if (!isValidEmail(email)) {
            Alert.alert('Invalid Email', 'Please enter a valid email address.');
            return;
        }

        if (password !== confirmPassword) {
            Alert.alert('Error', 'Passwords do not match.');
            return;
        }

        try {
            const uploadedImageUrl = profileImage
                ? await uploadImageToCloudinary(profileImage)
                : 'https://res.cloudinary.com/durt06inx/image/upload/v1746386440/WhatsApp_Image_2025-05-05_at_12.20.22_AM_du0erz.jpg';
            const lowerCaseEmail = email.toLowerCase();
            const user = await signUp(email, password, fullName, bio, uploadedImageUrl);
            // const user = userCredential.user;
            setUser(user);
            console.log('Uploading image:', profileImage);

            await setDoc(doc(db, 'users', lowerCaseEmail), {
                // uid: user.uid,
                fullName,
                // email,
                bio,
                // profileImage: profileImage || null,
                profileImage: uploadedImageUrl,
                language: 'ur',
                createdAt: new Date()
            });

            // Create subcollections
            // await Promise.all([
            //     setDoc(doc(userRef, 'blocked', 'init'), { placeholder: true }),
            //     setDoc(doc(userRef, 'friends', 'init'), { placeholder: true }),
            //     setDoc(doc(userRef, 'requests_sent', 'init'), { placeholder: true }),
            //     setDoc(doc(userRef, 'requests_received', 'init'), { placeholder: true }),
            // ]);

            Alert.alert("Success", "Account created successfully.");
            navigation.navigate('ChatTabs');
        } catch (error) {
            Alert.alert("Error", error.message);
        }
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.background}
        >
            <ScrollView
                contentContainerStyle={styles.scrollContainer}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.container}>
                    <Text style={styles.title}>Create Account</Text>

                    <TouchableOpacity style={styles.profileImagePicker} onPress={pickImage}>
                        {profileImage ? (
                            <Image source={{ uri: profileImage }} style={styles.profileImage} />
                        ) : (
                            <>
                                <Ionicons name="person-circle-outline" size={80} color="#888" />
                                <View style={styles.editIcon}>
                                    <Entypo name="camera" size={20} color="white" />
                                </View>
                            </>
                        )}
                    </TouchableOpacity>

                    <TextInput
                        style={styles.input}
                        placeholder="Full Name"
                        value={fullName}
                        onChangeText={setFullName}
                    />
                    <TextInput
                        style={styles.input}
                        placeholder="Tell something about yourself"
                        value={bio}
                        onChangeText={setBio}
                    />
                    <TextInput
                        // style={[styles.input, styles.phoneInput]}
                        style={styles.input}
                        placeholder="Email"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        value={email}
                        onChangeText={setemail}
                    />
                    <TextInput
                        style={styles.input}
                        placeholder="Password"
                        secureTextEntry
                        value={password}
                        onChangeText={setPassword}
                    />
                    <TextInput
                        style={styles.input}
                        placeholder="Confirm Password"
                        secureTextEntry
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                    />

                    <TouchableOpacity style={styles.loginButton} onPress={handleSignUp}>
                        <Text style={styles.loginButtonText}>Sign Up</Text>
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                        <Text style={styles.link}>Already have an account? Login</Text>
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
        marginBottom: 30,
        color: '#333',
        marginTop: 20,
    },
    profileImagePicker: {
        width: 100,
        height: 100,
        borderRadius: 50,
        marginBottom: 20,
        overflow: 'hidden',
        borderWidth: 2,
        borderColor: '#ddd',
        justifyContent: 'center',
        alignItems: 'center',
        position: 'relative',
        alignSelf: 'center',
    },
    profileImage: {
        width: '100%',
        height: '100%',
    },
    input: {
        width: '100%',
        height: 55,
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 10,
        paddingHorizontal: 15,
        marginBottom: 20,
        fontSize: 16,
        backgroundColor: '#f9f9f9',
    },
    phoneInputContainer: {
        flexDirection: 'row',
        width: '100%',
        marginBottom: 20,
    },
    countryCodeButton: {
        height: 55,
        borderWidth: 1,
        borderColor: '#ddd',
        borderTopLeftRadius: 10,
        borderBottomLeftRadius: 10,
        justifyContent: 'center',
        paddingHorizontal: 15,
        backgroundColor: '#f9f9f9',
    },
    countryCodeText: {
        fontSize: 16,
    },
    phoneInput: {
        borderTopLeftRadius: 0,
        borderBottomLeftRadius: 0,
        borderLeftWidth: 0,
        flex: 1,
    },
    loginButton: {
        backgroundColor: '#007bff',
        paddingVertical: 15,
        borderRadius: 10,
        width: '100%',
        alignItems: 'center',
        marginBottom: 20,
    },
    loginButtonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
    link: {
        marginTop: 15,
        color: '#007bff',
        fontSize: 16,
    },
    iconContainer: {
        position: 'relative',
        justifyContent: 'center',
        alignItems: 'center',
    },
    editIcon: {
        position: 'absolute',
        bottom: 5,
        right: 5,
        backgroundColor: '#007bff',
        borderRadius: 12,
        padding: 6,
    },
});

export default SignUpScreen;