import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Platform, Modal, FlatList, Alert } from 'react-native';
import { Ionicons, AntDesign } from '@expo/vector-icons';
import languages from '../assets/data/languages.json';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logout } from './authService';
import { useNavigation } from '@react-navigation/native';
import { doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { deleteUser } from 'firebase/auth';
import { auth, db } from '../firebase';
import { useUser } from '../UserContext';

const SettingsScreen = ({ setUser }) => {
    const navigation = useNavigation();
    const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0 });
    const [selectedLanguage, setSelectedLanguage] = useState('English');
    const [showLanguageDropdown, setShowLanguageDropdown] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [filteredLanguages, setFilteredLanguages] = useState(languages);
    const languageOptionRef = useRef(null);
    const [deleteConfirmationVisible, setDeleteConfirmationVisible] = useState(false);
    const [confirmationModalVisible, setConfirmationModalVisible] = useState(false);
    const [confirmationMessage, setConfirmationMessage] = useState('');
    const [confirmationIcon, setConfirmationIcon] = useState(null);
    const [lang, setLang] = useState('');
    const [userData, setUserData] = useState({
        uid: '',
        fullName: 'John Doe',
        email: 'johndoe@testing.com',
        bio: 'Available',
        profileImage: null
    });
    const { user, refreshUser } = useUser();

    useEffect(() => {
        const loadUserData = async () => {
            try {
                const storedUser = await AsyncStorage.getItem('user');
                if (storedUser) {
                    const parsedUser = JSON.parse(storedUser);
                    setUserData(parsedUser);
                    const userLangCode = parsedUser.language;

                    const match = languages.find(lang => lang.code === userLangCode);
                    if (match) {
                        setSelectedLanguage(match.language);
                        setLang(userLangCode);
                    } else {
                        setSelectedLanguage('English');
                        setLang('en');
                    }
                }
            } catch (error) {
                console.error('Error loading user data:', error);
            }
        };

        loadUserData();
    }, []);

    const handleLanguageOptionPress = () => {
        if (languageOptionRef.current) {
            languageOptionRef.current.measureInWindow((x, y, width, height) => {
                setDropdownPosition({
                    top: y + height + 5,
                    left: x + width - 250 // Adjusted for wider dropdown
                });
                setShowLanguageDropdown(true);
            });
        }
    };

    const handleLangChange = async (item) => {
        try {
            setLang(item.code);
            setShowLanguageDropdown(false);
            const updatedUser = {
                ...userData,
                language: item.code,
            };

            await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
            // console.log('Async set')

            if (userData.email) {
                const userRef = doc(db, 'users', userData.email);
                // console.log('email exists')
                setSelectedLanguage(item.language);
                await updateDoc(userRef, {
                    language: item.code,
                });
                // console.log("updated")
            }

            setUserData(updatedUser);
            Alert.alert('Success', 'Language Preference Changed successfully!');
        } catch (error) {
            Alert.alert('Error', error.message);
            console.error('Update error:', error);
        }
    };

    const handleDeleteAccount = () => {
        setDeleteConfirmationVisible(true);
    };

    const confirmDeleteAccount = async () => {
        try {
            setDeleteConfirmationVisible(false);


            const userRef = doc(db, 'users', user.email);
            await deleteDoc(userRef);

            await deleteUser(auth.currentUser);

            await handleLogout();
            setConfirmationIcon(<AntDesign name="checkcircleo" size={60} color="#F44336" />);
            setConfirmationMessage('Account deleted successfully.');
            setConfirmationModalVisible(true);
        } catch (error) {
            if (error.code === 'auth/requires-recent-login') {
                Alert.alert('Error', 'Please log in again to delete your account.');
            } else {
                Alert.alert('Error', error.message);
            }
            console.error('Delete account error:', error);
        }
    };

    const handleLogout = async () => {
        await logout(setUser);
        // navigation.replace('Login');
    };

    const closeConfirmationModal = () => {
        setConfirmationModalVisible(false);
    };

    return (
        <View style={styles.container}>
            <TouchableOpacity style={styles.option} onPress={() => navigation.navigate('ProfileScreen')}>
                <View style={styles.optionLeft}>
                    <Ionicons name="person-outline" size={24} color="#555" style={styles.icon} />
                    <Text style={styles.optionText}>Edit Profile</Text>
                </View>
                <Ionicons name="chevron-forward-outline" size={20} color="#aaa" />
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.option}
                onPress={handleLanguageOptionPress}
                ref={languageOptionRef}
            >
                <View style={styles.optionLeft}>
                    <Ionicons name="globe-outline" size={24} color="#555" style={styles.icon} />
                    <Text style={styles.optionText}>Language Preference</Text>
                </View>
                <View style={styles.dropdownValueContainer}>
                    <Text style={styles.dropdownValue}>{selectedLanguage}</Text>
                    <Ionicons name="chevron-down-outline" size={16} color="#555" />
                </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.option} onPress={() => navigation.navigate('Bin')}>
                <View style={styles.optionLeft}>
                    <Ionicons name="trash-outline" size={24} color="#555" style={styles.icon} />
                    <Text style={styles.optionText}>Deleted Chats</Text>
                </View>
                <Ionicons name="chevron-forward-outline" size={20} color="#aaa" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.option} onPress={() => navigation.navigate('Blocked')}>
                <View style={styles.optionLeft}>
                    <Ionicons name="ban-outline" size={24} color="#555" style={styles.icon} />
                    <Text style={styles.optionText}>Blocked Contacts</Text>
                </View>
                <Ionicons name="chevron-forward-outline" size={20} color="#aaa" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.option} onPress={() => navigation.navigate('ChangePswd')}>
                <View style={styles.optionLeft}>
                    <Ionicons name="key-outline" size={24} color="#555" style={styles.icon} />
                    <Text style={styles.optionText}>Change Password</Text>
                </View>
                <Ionicons name="chevron-forward-outline" size={20} color="#aaa" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.option} onPress={handleDeleteAccount}>
                <View style={styles.optionLeft}>
                    <Ionicons name="trash-bin-outline" size={24} color="#e74c3c" style={styles.icon} />
                    <Text style={[styles.optionText, { color: '#e74c3c' }]}>Delete Account</Text>
                </View>
                <Ionicons name="chevron-forward-outline" size={20} color="#aaa" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                <Ionicons name="log-out-outline" size={24} color="white" style={styles.logoutIcon} />
                <Text style={styles.logoutButtonText}>Logout</Text>
            </TouchableOpacity>

            {/* Language Dropdown Modal */}
            <Modal
                visible={showLanguageDropdown}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setShowLanguageDropdown(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setShowLanguageDropdown(false)}
                >
                    <View style={[styles.dropdownContainer, {
                        position: 'absolute',
                        top: dropdownPosition.top,
                        left: dropdownPosition.left,
                        width: 250 // Wider for better search experience
                    }]}>
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Search languages..."
                            value={searchQuery}
                            onChangeText={(text) => {
                                setSearchQuery(text);
                                setFilteredLanguages(
                                    languages.filter(lang =>
                                        lang.language.toLowerCase().includes(text.toLowerCase())
                                    )
                                );
                            }}
                            autoFocus={true}
                        />
                        <FlatList
                            data={filteredLanguages}
                            keyExtractor={(item) => item.code}
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    style={styles.dropdownItem}
                                    onPress={() => handleLangChange(item)}
                                >
                                    <Text style={[
                                        styles.dropdownItemText,
                                        selectedLanguage === item.language && styles.selectedItem
                                    ]}>
                                        {item.language}
                                    </Text>
                                </TouchableOpacity>
                            )}
                            keyboardShouldPersistTaps="handled"
                        />
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* Delete Account Confirmation Modal */}
            <Modal
                visible={deleteConfirmationVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setDeleteConfirmationVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setDeleteConfirmationVisible(false)}
                >
                    <View style={styles.confirmationModal}>
                        <Text style={styles.modalText}>Are you sure you want to delete your account?</Text>
                        <View style={styles.modalButtons}>
                            <TouchableOpacity onPress={() => setDeleteConfirmationVisible(false)} style={styles.modalButtonCancel}>
                                <Text style={styles.modalButtonText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={confirmDeleteAccount} style={styles.modalButtonWithdraw}>
                                <Text style={styles.withdrawModalButtonText}>Delete</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* General Confirmation Modal */}
            <Modal
                visible={confirmationModalVisible}
                transparent
                animationType="fade"
                onRequestClose={closeConfirmationModal}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={closeConfirmationModal}
                >
                    <View style={styles.confirmationModal}>
                        {confirmationIcon}
                        <Text style={styles.modalText}>{confirmationMessage}</Text>
                        <TouchableOpacity
                            onPress={closeConfirmationModal}
                            style={styles.modalButtonOkay}
                        >
                            <Text style={styles.confirmationModalButtonText}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'ios' ? 40 : 20,
        backgroundColor: '#f9f9f9',
    },
    option: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 15,
        borderBottomWidth: 1,
        borderColor: '#eee',
        backgroundColor: 'white',
        borderRadius: 8,
        marginBottom: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 1,
    },
    optionLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    icon: {
        marginRight: 15,
    },
    optionText: {
        fontSize: 18,
        color: '#333',
    },
    dropdownValueContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    dropdownValue: {
        marginRight: 5,
        color: '#555',
    },
    logoutButton: {
        marginTop: 30,
        backgroundColor: '#e74c3c',
        paddingVertical: 12,
        borderRadius: 8,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 2,
    },
    logoutIcon: {
        marginRight: 10,
    },
    logoutButtonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    dropdownContainer: {
        backgroundColor: 'white',
        borderRadius: 8,
        width: 150,
        maxHeight: 200,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
    },
    dropdownItem: {
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    dropdownItemText: {
        fontSize: 16,
        color: '#333',
    },
    selectedItem: {
        color: '#007bff',
        fontWeight: 'bold',
    },
    searchInput: {
        padding: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        fontSize: 16,
    },
    dropdownContainer: {
        backgroundColor: 'white',
        borderRadius: 8,
        maxHeight: 300,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
    },
    dropdownItem: {
        padding: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    dropdownItemText: {
        fontSize: 16,
        color: '#333',
    },
    selectedItem: {
        color: '#007bff',
        fontWeight: 'bold',
    },
    confirmationModal: {
        width: 300,
        backgroundColor: '#fff',
        padding: 20,
        borderRadius: 10,
        alignItems: 'center',
    },
    modalText: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 15,
    },
    modalButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
    },
    modalButtonWithdraw: {
        backgroundColor: 'transparent', // Or 'white'
        borderColor: '#FF3B30',
        borderWidth: 1,
        padding: 10,
        borderRadius: 5,
        flex: 1,
        marginHorizontal: 5,
        alignItems: 'center',
    },
    modalButtonOkay: {
        backgroundColor: 'gray',
        padding: 10,
        borderRadius: 5,
        alignItems: 'center',
        justifyContent: 'center',
        // marginTop: 15,
    },
    modalButtonCancel: {
        backgroundColor: 'transparent',
        borderColor: 'gray',
        borderWidth: 1,
        padding: 10,
        borderRadius: 5,
        flex: 1,
        marginHorizontal: 5,
        alignItems: 'center',
        justifyContent: 'center',
    },
    modalButtonText: {
        color: 'gray',
        fontWeight: 'bold',
    },
    confirmationModalButtonText: {
        color: '#fff',
        fontWeight: 'bold',
    },
    withdrawModalButtonText: {
        color: '#FF3B30',
        fontWeight: 'bold',
    },
});

export default SettingsScreen;