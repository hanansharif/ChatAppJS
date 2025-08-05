import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image, ScrollView, Alert, KeyboardAvoidingView, Platform, Keyboard } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons, Entypo } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { uploadImageToCloudinary } from './cloudinary';

const ProfileScreen = () => {
    const [userData, setUserData] = useState({
        uid: '',
        fullName: 'John Doe',
        email: 'johndoe@testing.com',
        bio: 'Available',
        profileImage: null
    });
    const [isEditingName, setIsEditingName] = useState(false);
    const [isEditingBio, setIsEditingBio] = useState(false);
    const [tempName, setTempName] = useState('');
    const [tempBio, setTempBio] = useState('');
    const [showUpdateButton, setShowUpdateButton] = useState(false);
    const [keyboardVisible, setKeyboardVisible] = useState(false);

    // Load user data from AsyncStorage
    useEffect(() => {
        const loadUserData = async () => {
            try {
                const storedUser = await AsyncStorage.getItem('user');
                if (storedUser) {
                    const parsedUser = JSON.parse(storedUser);
                    setUserData(parsedUser);
                    setTempName(parsedUser.fullName);
                    setTempBio(parsedUser.bio);
                }
            } catch (error) {
                console.error('Error loading user data:', error);
            }
        };

        loadUserData();
    }, []);

    // Keyboard listeners (keep your existing implementation)
    useEffect(() => {
        const keyboardDidShowListener = Keyboard.addListener(
            'keyboardDidShow',
            () => setKeyboardVisible(true)
        );
        const keyboardDidHideListener = Keyboard.addListener(
            'keyboardDidHide',
            () => setKeyboardVisible(false)
        );

        return () => {
            keyboardDidShowListener.remove();
            keyboardDidHideListener.remove();
        };
    }, []);

    // Image picker permission (keep your existing implementation)
    useEffect(() => {
        (async () => {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission Denied', 'Sorry, we need camera roll permissions.');
            }
        })();
    }, []);

    const pickImage = async () => {
        try {
            let result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.7,
            });

            if (!result.canceled) {
                const imageSize = result.assets[0].fileSize;
                const maxSize = 10 * 1024 * 1024; // 10MB

                if (imageSize > maxSize) {
                    Alert.alert("Error", "Image exceeds 10MB limit");
                    return;
                }

                setUserData(prev => ({ ...prev, profileImage: result.assets[0].uri }));
                setShowUpdateButton(true);
            }
        } catch (error) {
            console.error('Image picker error:', error);
        }
    };

    const handleEditName = () => {
        setIsEditingName(true);
        setTempName(userData.fullName);
    };

    const handleSaveName = () => {
        setUserData(prev => ({ ...prev, fullName: tempName }));
        setIsEditingName(false);
        setShowUpdateButton(true);
    };

    const handleEditBio = () => {
        setIsEditingBio(true);
        setTempBio(userData.bio);
    };

    const handleSaveBio = () => {
        setUserData(prev => ({ ...prev, bio: tempBio }));
        setIsEditingBio(false);
        setShowUpdateButton(true);
    };

    const handleUpdateProfile = async () => {
        try {
            let imageUrl = userData.profileImage;

            // Check if it's a local URI (needs upload)
            if (imageUrl && imageUrl.startsWith('file://')) {
                imageUrl = await uploadImageToCloudinary(imageUrl);
            }

            const updatedUser = {
                ...userData,
                fullName: tempName || userData.fullName,
                bio: tempBio || userData.bio,
                profileImage: imageUrl || userData.profileImage
            };

            // Update AsyncStorage
            await AsyncStorage.setItem('user', JSON.stringify(updatedUser));

            // Update Firebase
            if (userData.email) {
                const userRef = doc(db, 'users', userData.email);
                await updateDoc(userRef, {
                    fullName: updatedUser.fullName,
                    bio: updatedUser.bio,
                    profileImage: updatedUser.profileImage,
                    updatedAt: new Date() // Add timestamp
                });
            }

            setUserData(updatedUser);
            setShowUpdateButton(false);
            Alert.alert('Success', 'Profile updated successfully!');
        } catch (error) {
            Alert.alert('Error', error.message);
            console.error('Update error:', error);
        }
    };

    const handleUndoChanges = async () => {
        try {
            // Get the latest from Firebase instead of local storage
            if (userData.uid) {
                const userRef = doc(db, 'users', userData.uid);
                const docSnap = await getDoc(userRef);

                if (docSnap.exists()) {
                    const firebaseUser = docSnap.data();
                    await AsyncStorage.setItem('user', JSON.stringify(firebaseUser));
                    setUserData(firebaseUser);
                    setTempName(firebaseUser.fullName);
                    setTempBio(firebaseUser.bio);
                }
            }

            setShowUpdateButton(false);
            setIsEditingName(false);
            setIsEditingBio(false);
        } catch (error) {
            console.error('Error reverting changes:', error);
        }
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
                    {/* Profile Image */}
                    <TouchableOpacity style={styles.profileImageContainer} onPress={pickImage}>
                        {userData.profileImage ? (
                            <Image source={{ uri: userData.profileImage }} style={styles.profileImage} />
                        ) : (
                            <Ionicons name="person-circle-outline" size={80} color="#888" />
                        )}
                        <View style={styles.editIcon}>
                            <Entypo name="camera" size={20} color="white" />
                        </View>
                    </TouchableOpacity>

                    {/* Name */}
                    <TouchableOpacity style={styles.item} onPress={handleEditName}>
                        <Text style={styles.label}>Name</Text>
                        <View style={styles.valueContainer}>
                            {isEditingName ? (
                                <TextInput
                                    style={styles.editableText}
                                    value={tempName}
                                    onChangeText={setTempName}
                                    onBlur={handleSaveName}
                                    autoFocus
                                />
                            ) : (
                                <>
                                    <Text style={styles.value}>{userData.fullName}</Text>
                                    <Entypo name="chevron-right" size={20} color="#aaa" />
                                </>
                            )}
                        </View>
                    </TouchableOpacity>

                    {/* Bio */}
                    <TouchableOpacity style={styles.item} onPress={handleEditBio}>
                        <Text style={styles.label}>Bio</Text>
                        <View style={styles.valueContainer}>
                            {isEditingBio ? (
                                <TextInput
                                    style={[styles.editableText, styles.bioInput]}
                                    multiline
                                    value={tempBio}
                                    onChangeText={setTempBio}
                                    onBlur={handleSaveBio}
                                    autoFocus
                                />
                            ) : (
                                <>
                                    <Text style={styles.value}>{userData.bio}</Text>
                                    <Entypo name="chevron-right" size={20} color="#aaa" />
                                </>
                            )}
                        </View>
                    </TouchableOpacity>

                    {/* Email (read-only) */}
                    <View style={styles.item}>
                        <Text style={styles.label}>Email</Text>
                        <Text style={styles.value}>{userData.email}</Text>
                    </View>

                    {/* Update and Undo Buttons */}
                    {showUpdateButton && (
                        <View style={[
                            styles.buttonContainer,
                            keyboardVisible && styles.buttonContainerKeyboardVisible
                        ]}>
                            <TouchableOpacity style={styles.updateButton} onPress={handleUpdateProfile}>
                                <Text style={styles.buttonText}>Update Profile</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.undoButton} onPress={handleUndoChanges}>
                                <Text style={styles.undoButtonText}>Undo Changes</Text>
                            </TouchableOpacity>
                        </View>
                    )}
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
    profileImageContainer: {
        width: 120,
        height: 120,
        borderRadius: 60,
        marginBottom: 30,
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
    editIcon: {
        position: 'absolute',
        bottom: 10,
        right: 10,
        backgroundColor: '#007bff',
        borderRadius: 12,
        padding: 6,
    },
    item: {
        paddingVertical: 15,
        paddingHorizontal: 20,
        backgroundColor: 'white',
        marginBottom: 1,
    },
    label: {
        fontSize: 16,
        color: '#666',
    },
    valueContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 5,
    },
    value: {
        fontSize: 18,
        color: '#333',
    },
    editableText: {
        fontSize: 18,
        color: '#333',
        borderBottomWidth: 1,
        borderColor: '#007bff',
        paddingVertical: 5,
        marginTop: 10,
    },
    bioInput: {
        textAlignVertical: 'top',
        minHeight: 60,
    },
    buttonContainer: {
        width: '100%',
        marginTop: 30,
        alignItems: 'center',
        paddingBottom: 20,
    },
    buttonContainerKeyboardVisible: {
        marginBottom: 100, // Add extra space when keyboard is visible
    },
    updateButton: {
        backgroundColor: '#007bff', // Facebook blue
        paddingVertical: 15,
        borderRadius: 10,
        width: '100%',
        alignItems: 'center',
        marginBottom: 10, // Space between buttons
    },
    undoButton: {
        backgroundColor: 'lightgray', // No background
        paddingVertical: 15,
        borderRadius: 10,
        width: '100%',
        alignItems: 'center',
        // borderWidth: 1,
        // borderColor: 'lightgray', // Red border for undo
    },
    buttonText: {
        color: 'white', // For Update
        fontSize: 18,
        fontWeight: 'bold',
    },
    undoButtonText: {
        color: '#333', // Red text for undo
        fontSize: 18,
        fontWeight: 'bold',
    },
});

export default ProfileScreen;