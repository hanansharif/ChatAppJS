import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, FlatList, TouchableOpacity, Image, StyleSheet, Modal, TextInput, Keyboard, Platform } from 'react-native';
import { Ionicons, AntDesign, Feather, Entypo } from '@expo/vector-icons';
import initialUsers from '../assets/data/initialUsers.json';
import currentUser from '../assets/data/currentUser.json';
import { useFocusEffect } from '@react-navigation/native';
import { db } from '../firebase';
import { collection, getDocs, getDoc, setDoc, doc, deleteDoc, updateDoc, arrayUnion } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUser } from '../UserContext';

const FriendsScreen = ({ navigation }) => {
    const [dropdownVisible, setDropdownVisible] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [requestModalVisible, setRequestModalVisible] = useState(false);
    const [blockModalVisible, setBlockModalVisible] = useState(false);
    const [isSearchVisible, setIsSearchVisible] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [filteredUsers, setFilteredUsers] = useState([]);
    const [confirmationModalVisible, setConfirmationModalVisible] = useState(false);
    const [confirmationMessage, setConfirmationMessage] = useState('');
    const [confirmationIcon, setConfirmationIcon] = useState(null);
    const [usersList, setUsersList] = useState([]);
    const [removingFriend, setRemovingFriend] = useState(false);
    const [blockingUser, setBlockingUser] = useState(false);
    const [selectedUserEmail, setSelectedUserEmail] = useState(null);
    const [selectedUserFullName, setSelectedUserFullName] = useState(null);
    const [selectedUserProfileImage, setSelectedUserProfileImage] = useState(null);
    // const [user, setUser] = useState(null);
    const { user, refreshUser } = useUser();

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const snapshot = await getDocs(collection(db, 'users', user.email, 'friends'));
                const users = [];

                snapshot.forEach(doc => {
                    const userData = doc.data();
                    const otherUserEmail = doc.id;
                    users.push({ id: otherUserEmail, ...userData });
                });
                setUsersList(users);
                setFilteredUsers(users);
            } catch (error) {
                console.log('Error fetching users:', error);
            }
        };
        fetchUsers();
        const unsubscribe = navigation.addListener('focus', fetchUsers);
        return unsubscribe;
    }, [user?.email]);

    useEffect(() => {
        const unsubscribe = navigation.addListener('focus', refreshUser);
        return unsubscribe;
    }, [navigation, refreshUser]);

    useEffect(() => {
        const loadUser = async () => {
            const storedUser = await AsyncStorage.getItem('user');
            if (storedUser) setUser(JSON.parse(storedUser));
        };

        loadUser();
    }, []);

    const handleRemoveContact = (targetUser) => {
        // setSelectedUser(user);
        setSelectedUserEmail(targetUser.id);
        setSelectedUserFullName(targetUser.fullName);
        setSelectedUserProfileImage(targetUser.profileImage);
        setRequestModalVisible(true);
    };

    const removeFriend = async () => {
        setRemovingFriend(true);

        try {
            await deleteDoc(doc(db, 'users', user.email, 'friends', selectedUserEmail));
            await deleteDoc(doc(db, 'users', selectedUserEmail, 'friends', user.email));
            setFilteredUsers(prevUsers => prevUsers.filter(u => u.id !== selectedUserEmail));
            setUsersList(prevUsers => prevUsers.filter(u => u.id !== selectedUserEmail));
            setRequestModalVisible(false);
            setConfirmationIcon(<AntDesign name="frowno" size={60} color="#F44336" />); // Set icon
            setConfirmationMessage("Unfriended successfully."); // Set message
            setConfirmationModalVisible(true); // Show modal
        } catch (error) {
            console.error('Error while sending friend request:', error);
            Alert.alert('Error', 'Failed to send friend request.');
        } finally {
            setRemovingFriend(false);
        }
        // setFilteredUsers(filteredUsers.filter(user => user.id !== selectedUser.id)); // Remove user
    };

    const handleBlockUser = (targetUser) => {
        // setSelectedUser(user);
        setSelectedUserEmail(targetUser.id);
        setSelectedUserFullName(targetUser.fullName);
        setSelectedUserProfileImage(targetUser.profileImage);
        setBlockModalVisible(true);
    };

    const confirmBlockUser = async () => {
        setBlockingUser(true);

        try {
            await deleteDoc(doc(db, 'users', user.email, 'friends', selectedUserEmail));
            await deleteDoc(doc(db, 'users', selectedUserEmail, 'friends', user.email));
            const currentUserBlocksRef = collection(db, 'users', user.email, 'blocked_users');
            await setDoc(doc(currentUserBlocksRef, selectedUserEmail), {
                blockedAt: new Date(),
                fullName: selectedUserFullName,
                profileImage: selectedUserProfileImage,

            });
            setFilteredUsers(prevUsers => prevUsers.filter(u => u.id !== selectedUserEmail));
            setUsersList(prevUsers => prevUsers.filter(u => u.id !== selectedUserEmail));
            const chatId1 = `${user.email}_${selectedUserEmail}`;
            const chatId2 = `${selectedUserEmail}_${user.email}`;

            const chatDocRef1 = doc(db, 'chats', chatId1);
            const chatDocRef2 = doc(db, 'chats', chatId2);

            const chatSnap1 = await getDoc(chatDocRef1);
            const chatSnap2 = await getDoc(chatDocRef2);

            if (chatSnap1.exists()) {
                await deleteDoc(chatDocRef1);
                console.log(`Chat ${chatId1} deleted.`);
            } else if (chatSnap2.exists()) {
                await deleteDoc(chatDocRef2);
                console.log(`Chat ${chatId2} deleted.`);
            } else {
                console.log('No chat found with this user.');
            }
            setBlockModalVisible(false);
            setConfirmationIcon(<AntDesign name="frowno" size={60} color="#F44336" />); // Set icon
            setConfirmationMessage("User Blocked successfully."); // Set message
            setConfirmationModalVisible(true); // Show modal
        } catch (error) {
            console.error('Error while blocking user:', error);
            Alert.alert('Error', 'Failed to block user.');
        } finally {
            setBlockingUser(false);
        }
        // setFilteredUsers(filteredUsers.filter(user => user.id !== selectedUser.id)); // Remove user
        // setBlockModalVisible(false);
        // setConfirmationIcon(<AntDesign name="frowno" size={60} color="#F44336" />); // Set icon
        // setConfirmationMessage("User blocked successfully."); // Set message
        // setConfirmationModalVisible(true); // Show modal
    };

    useEffect(() => {
        if (searchText) {
            const filtered = usersList.filter(u =>
                u.fullName?.toLowerCase().includes(searchText.toLowerCase()) ||
                u.bio?.toLowerCase().includes(searchText.toLowerCase())
            );
            setFilteredUsers(filtered);
        } else {
            setFilteredUsers(usersList);
        }
    }, [searchText, usersList]);

    const toggleSearch = () => {
        setIsSearchVisible(!isSearchVisible);
        setSearchText('');
        Keyboard.dismiss();
    };

    const menuProviderRef = useRef(null);

    useFocusEffect(
        useCallback(() => {
            return () => {
                menuProviderRef.current?.closeMenu();
            };
        }, [])
    );

    return (
        // <MenuProvider ref={menuProviderRef}>
        <View style={styles.container}>
            {/* Header with Profile Dropdown */}
            <View style={styles.header}>
                {!isSearchVisible ? (
                    <View style={styles.headerContent}>
                        <Text style={styles.headerTitle}>Friends</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <TouchableOpacity onPress={toggleSearch}>
                                <Feather name="search" size={24} color="#666" />
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => setDropdownVisible(true)} style={styles.buttonGap}>
                                <Image source={{ uri: user?.profileImage }} style={styles.profileImage} />
                            </TouchableOpacity>
                        </View>
                    </View>
                ) : ( // Show search bar
                    <View style={styles.searchContainer}>
                        <TextInput
                            style={styles.searchBar}
                            placeholder="Search..."
                            onChangeText={setSearchText}
                            value={searchText}
                            autoFocus={true} // Automatically focus on the search bar
                            onBlur={() => {
                                if (searchText === "") {
                                    toggleSearch();
                                }
                            }}
                        />
                        <TouchableOpacity onPress={toggleSearch}>
                            <AntDesign name="close" size={24} color="#666" />
                        </TouchableOpacity>
                    </View>
                )}
            </View>

            {/* Dropdown Menu */}
            <Modal
                visible={dropdownVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setDropdownVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay1}
                    activeOpacity={1}
                    onPress={() => setDropdownVisible(false)}
                >
                    <View style={styles.dropdownMenu}>
                        <TouchableOpacity
                            style={styles.dropdownItem}
                            onPress={() => {
                                setDropdownVisible(false);
                                navigation.navigate('ProfileScreen');
                            }}
                        >
                            <Text style={styles.dropdownText}>Profile</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.dropdownItem, { borderBottomWidth: 0 }]}
                            onPress={() => {
                                setDropdownVisible(false);
                                navigation.navigate('SettingsScreen');
                            }}
                        >
                            <Text style={styles.dropdownText}>Settings</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>

            <FlatList
                data={filteredUsers}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <TouchableOpacity
                        onPress={() => navigation.navigate('ChatScreen', { userEmail: item.id, userName: item.fullName, userImage: item.profileImage, userLang: item.language })}
                    >
                        <View style={styles.userItem}>
                            <Image source={{ uri: item.profileImage }} style={styles.userImage} />
                            <View style={styles.userInfo}>
                                <Text style={styles.userName}>{item.fullName}</Text>
                            </View>

                            <View style={styles.iconContainer}>
                                <TouchableOpacity onPress={() => handleRemoveContact(item)} disabled={removingFriend}>
                                    <AntDesign name="deleteuser" size={28} color="#F44336" style={styles.icon} />
                                </TouchableOpacity>
                                <TouchableOpacity onPress={() => handleBlockUser(item)} disabled={blockingUser}>
                                    <Entypo name="block" size={26} color="#F44336" style={styles.icon} />
                                </TouchableOpacity>
                            </View>
                        </View>
                    </TouchableOpacity>
                )}
                ListEmptyComponent={() => (
                    <View style={styles.emptyListContainer}>
                        <Text style={styles.emptyListText}>No friends to show.</Text>
                    </View>
                )}
            />


            {/* Request Sent Modal */}
            <Modal
                visible={requestModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setRequestModalVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setRequestModalVisible(false)}
                >
                    <View style={styles.requestModal}>
                        <Text style={styles.modalText}>Unfriend {selectedUserFullName}?</Text>
                        <View style={styles.modalButtons}>
                            <TouchableOpacity onPress={() => setRequestModalVisible(false)} style={styles.modalButtonCancel} disabled={removingFriend}>
                                <Text style={styles.modalButtonText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={removeFriend} style={styles.modalButtonWithdraw} disabled={removingFriend}>
                                <Text style={styles.withdrawModalButtonText}>{removingFriend ? 'Removing...' : 'Unfriend'}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* Block Confirmation Modal */}
            <Modal
                visible={blockModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setBlockModalVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setBlockModalVisible(false)}
                >
                    <View style={styles.requestModal}>
                        <Text style={styles.modalText}>Block {selectedUserFullName}?</Text>
                        <View style={styles.modalButtons}>
                            <TouchableOpacity onPress={() => setBlockModalVisible(false)} style={styles.modalButtonCancel} disabled={blockingUser}>
                                <Text style={styles.modalButtonText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={confirmBlockUser} style={styles.modalButtonWithdraw} disabled={blockingUser}>
                                <Text style={styles.withdrawModalButtonText}>{blockingUser ? 'Blocking...' : 'Block'}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </TouchableOpacity>
            </Modal>
            <Modal
                visible={confirmationModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setConfirmationModalVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setConfirmationModalVisible(false)}
                >
                    <View style={styles.requestModal}>
                        {confirmationIcon}
                        <Text style={styles.modalText}>{confirmationMessage}</Text>
                        <TouchableOpacity
                            onPress={() => setConfirmationModalVisible(false)}
                            style={styles.modalButtonOkay}
                        >
                            <Text style={styles.confirmationModalButtonText}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>
        </View>
        // {/* </MenuProvider> */ }
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        flexDirection: 'row',
        // justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        paddingTop: Platform.OS === 'ios' ? 60 : 20,
        borderBottomWidth: 1,
        borderBottomColor: '#ddd',
    },
    headerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        justifyContent: 'space-between',
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    searchBar: {
        flex: 1, // Takes up available space
        height: 40,
        borderColor: '#ddd',
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 10,
        marginRight: 10,
        backgroundColor: '#fff',
    },
    buttonGap: {
        marginLeft: 20,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
    },
    profileImage: {
        width: 40,
        height: 40,
        borderRadius: 20,
    },
    userItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#ddd',
    },
    userImage: {
        width: 50,
        height: 50,
        borderRadius: 25,
        marginRight: 15,
    },
    userInfo: {
        flex: 1,
    },
    userName: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    userDescription: {
        color: '#666',
    },
    iconContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    icon: {
        marginHorizontal: 10,
    },
    // Dropdown styles
    modalOverlay1: {
        flex: 1,
        justifyContent: 'flex-start',
        alignItems: 'flex-end',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    dropdownMenu: {
        width: 150,
        backgroundColor: 'white',
        borderRadius: 8,
        marginTop: 80,
        marginRight: 20,
        paddingVertical: 8,
        elevation: 3,
    },
    dropdownItem: {
        padding: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    dropdownText: {
        fontSize: 16,
    },
    // Request Modal Styles
    requestModal: {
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
        // flex: 1,
        alignItems: 'center',
        justifyContent: 'center', // Add this line!
    },
    modalButtonCancel: {
        // backgroundColor: 'gray',
        backgroundColor: 'transparent',
        borderColor: 'gray',
        borderWidth: 1,
        padding: 10,
        borderRadius: 5,
        flex: 1,
        marginHorizontal: 5,
        alignItems: 'center',
        justifyContent: 'center', // Add this line!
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
    emptyListContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 20, // Add some padding
    },
    emptyListText: {
        fontSize: 18,
        color: '#888', // Grayish color for the text
    },
});

export default FriendsScreen;