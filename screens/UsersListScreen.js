import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, FlatList, TouchableOpacity, Image, StyleSheet, Modal, TextInput, Keyboard, Platform } from 'react-native';
import { Ionicons, AntDesign, Entypo, Feather } from '@expo/vector-icons';
// import { Menu, MenuOptions, MenuOption, MenuTrigger, MenuProvider } from 'react-native-popup-menu';
import { useFocusEffect } from '@react-navigation/native';
import { db } from '../firebase';
import { collection, getDocs, setDoc, doc, updateDoc, arrayUnion } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUser } from '../UserContext';

const UsersListScreen = ({ navigation }) => {
    const [dropdownVisible, setDropdownVisible] = useState(false);
    const [requestModalVisible, setRequestModalVisible] = useState(false);
    const [blockModalVisible, setBlockModalVisible] = useState(false);
    const [isSearchVisible, setIsSearchVisible] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [filteredUsers, setFilteredUsers] = useState([]);
    const [confirmationModalVisible, setConfirmationModalVisible] = useState(false);
    const [confirmationMessage, setConfirmationMessage] = useState('');
    const [confirmationIcon, setConfirmationIcon] = useState(null);
    const [usersList, setUsersList] = useState([]);
    const [sendingRequest, setSendingRequest] = useState(false);
    const [blockingUser, setBlockingUser] = useState(false);
    const [selectedUserEmail, setSelectedUserEmail] = useState(null);
    const [selectedUserFullName, setSelectedUserFullName] = useState(null);
    const [selectedUserProfileImage, setSelectedUserProfileImage] = useState(null);

    const { user, refreshUser } = useUser();

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const snapshot = await getDocs(collection(db, 'users'));
                const users = [];
                const sentRequestsSnapshot = await getDocs(collection(db, 'users', user?.email, 'requests_sent'));
                const receivedRequestsSnapshot = await getDocs(collection(db, 'users', user?.email, 'requests_received'));
                const blockedUsersSnapshot = await getDocs(collection(db, 'users', user?.email, 'blocked_users'));
                const friendsSnapshot = await getDocs(collection(db, 'users', user?.email, 'friends'));

                const sentTo = new Set(sentRequestsSnapshot.docs.map(doc => doc.id));
                const receivedFrom = new Set(receivedRequestsSnapshot.docs.map(doc => doc.id));
                const blockedSet = new Set(blockedUsersSnapshot.docs.map(doc => doc.id));
                const friendsSet = new Set(friendsSnapshot.docs.map(doc => doc.id));

                snapshot.forEach(doc => {
                    const userData = doc.data();
                    const otherUserEmail = doc.id;
                    if (
                        otherUserEmail !== user?.email &&
                        !sentTo.has(otherUserEmail) &&
                        !receivedFrom.has(otherUserEmail) &&
                        !blockedSet.has(otherUserEmail) &&
                        !friendsSet.has(otherUserEmail)
                    ) {
                        users.push({ id: otherUserEmail, ...userData });
                    }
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

    // Refresh user on focus
    useFocusEffect(
        useCallback(() => {
            refreshUser();
            return () => { };
        }, [refreshUser])
    );

    const handleSendFriendRequest = (targetUser) => {
        // setSelectedUser(targetUser);
        setSelectedUserEmail(targetUser.id);
        setSelectedUserFullName(targetUser.fullName);
        setSelectedUserProfileImage(targetUser.profileImage);
        setRequestModalVisible(true);
    };

    const sendRequest = async () => {
        // await refreshUser();
        console.log('Console here');
        if (!user || !selectedUserEmail) {
            Alert.alert('Error', 'Could not send request. User information missing.');
            console.log('Error: no object');
            setRequestModalVisible(false);
            return;
        }
        if (!user.uid) console.log('Error here');

        setSendingRequest(true);

        try {
            const currentUserRequestsSentRef = collection(db, 'users', user.email, 'requests_sent');
            const targetUserRequestsReceivedRef = collection(db, 'users', selectedUserEmail, 'requests_received');

            await Promise.all([
                await setDoc(doc(currentUserRequestsSentRef, selectedUserEmail), {
                    sentAt: new Date(),
                    fullName: selectedUserFullName,
                    profileImage: selectedUserProfileImage,
                }),
                await setDoc(doc(targetUserRequestsReceivedRef, user.email), {
                    receivedAt: new Date(),
                    fullName: user.fullName,
                    profileImage: user.profileImage,
                })
            ]);

            setFilteredUsers(prevUsers => prevUsers.filter(u => u.id !== selectedUserEmail));
            setUsersList(prevUsers => prevUsers.filter(u => u.id !== selectedUserEmail));

            setRequestModalVisible(false);
            setConfirmationIcon(<AntDesign name="smileo" size={60} color="#4CAF50" />);
            setConfirmationMessage(`Friend request sent to \n ${selectedUserFullName}`);
            setConfirmationModalVisible(true);

        } catch (error) {
            console.error('Error sending friend request:', error);
            Alert.alert('Error', 'Failed to send friend request.');
        } finally {
            setSendingRequest(false); // Enable the send button
        }
    };

    const handleBlockUser = (userToBlock) => {
        setSelectedUserEmail(userToBlock.id);
        setSelectedUserFullName(userToBlock.fullName);
        setSelectedUserProfileImage(userToBlock.profileImage);
        setBlockModalVisible(true);
    };

    const confirmBlockUser = async () => {
        if (!user?.email || !selectedUserEmail) {
            Alert.alert('Error', 'Could not block user. User information missing.');
            setBlockModalVisible(false);
            return;
        }

        setBlockingUser(true);

        try {
            const currentUserBlocksRef = collection(db, 'users', user.email, 'blocked_users');
            await setDoc(doc(currentUserBlocksRef, selectedUserEmail), {
                blockedAt: new Date(),
                fullName: selectedUserFullName,
                profileImage: selectedUserProfileImage,

            });

            setFilteredUsers(prev => prev.filter(u => u.id !== selectedUserEmail));
            setUsersList(prev => prev.filter(u => u.id !== selectedUserEmail));
            setBlockModalVisible(false);
            setConfirmationIcon(<AntDesign name="frowno" size={60} color="#F44336" />);
            setConfirmationMessage(`User ${selectedUserFullName} blocked successfully.`);
            setConfirmationModalVisible(true);
        } catch (error) {
            console.error('Error blocking user:', error);
            Alert.alert('Error', 'Failed to block user.');
        } finally {
            setBlockingUser(false);
        }
    };

    const toggleSearch = () => {
        setIsSearchVisible(!isSearchVisible);
        setSearchText('');
        Keyboard.dismiss();
    };

    const hasRequestBeenSentOrReceived = (otherUserEmail) => {
        const checkRequests = async () => {
            if (!user?.email) return false;

            const sentQuery = query(collection(db, 'users', user.email, 'requests_sent'), where('targetUserEmail', '==', otherUserEmail));
            const receivedQuery = query(collection(db, 'users', user.email, 'requests_received'), where('senderEmail', '==', otherUserEmail));

            const [sentSnapshot, receivedSnapshot] = await Promise.all([getDocs(sentQuery), getDocs(receivedQuery)]);
            return !sentSnapshot.empty || !receivedSnapshot.empty;
        };
        checkRequests();
        return false;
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
            <View style={styles.header}>
                {!isSearchVisible ? (
                    <View style={styles.headerContent}>
                        <Text style={styles.headerTitle}>Users</Text>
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

            {/* Users List */}
            <FlatList
                data={filteredUsers}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (<>
                    {!hasRequestBeenSentOrReceived(item.id) && (
                        <TouchableOpacity>
                            <View style={styles.userItem}>
                                <Image source={{ uri: item.profileImage }} style={styles.userImage} />
                                <View style={styles.userInfo}>
                                    <Text style={styles.userName}>{item.fullName}</Text>
                                    <Text style={styles.userDescription}>
                                        {item.bio?.length > 30 ? item.bio.substring(0, 30) + '...' : item.bio}
                                    </Text>
                                </View>

                                <View style={styles.iconContainer}>
                                    {/* {!item.requests_sent?.includes(user?.uid) && !item.requests_received?.includes(user?.uid) && ( */}
                                    <TouchableOpacity onPress={() => handleSendFriendRequest(item)} disabled={sendingRequest}>
                                        <AntDesign name="adduser" size={28} color="#4CAF50" style={styles.icon} />
                                    </TouchableOpacity>
                                    {/* )} */}
                                    <TouchableOpacity onPress={() => handleBlockUser(item)} disabled={blockingUser}>
                                        <Entypo name="block" size={26} color="#F44336" style={styles.icon} />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </TouchableOpacity>
                    )}
                </>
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
                        <Text style={styles.modalText}>Send Request to {selectedUserFullName}</Text>
                        <View style={styles.modalButtons}>
                            <TouchableOpacity onPress={() => setRequestModalVisible(false)} style={styles.modalButtonCancel} disabled={sendingRequest}>
                                <Text style={styles.modalButtonText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={sendRequest} style={styles.modalButtonOk} disabled={sendingRequest}>
                                <Text style={styles.sendModalButtonText}>{sendingRequest ? 'Sending...' : 'Send'}</Text>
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
        // </MenuProvider>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        flexDirection: 'row',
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
        flex: 1,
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
        textAlign: 'center',
    },
    modalButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
    },
    modalButtonWithdraw: {
        backgroundColor: 'transparent',
        borderColor: '#FF3B30',
        borderWidth: 1,
        padding: 10,
        borderRadius: 5,
        flex: 1,
        marginHorizontal: 5,
        alignItems: 'center',
    },
    modalButtonOk: {
        backgroundColor: 'transparent',
        borderColor: '#4CAF50',
        borderWidth: 1,
        padding: 10,
        borderRadius: 5,
        flex: 1,
        marginHorizontal: 5,
        alignItems: 'center',
        justifyContent: 'center',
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
    sendModalButtonText: {
        color: '#4CAF50',
        fontWeight: 'bold',
    },
    withdrawModalButtonText: {
        color: '#FF3B30',
        fontWeight: 'bold',
    },
});

export default UsersListScreen;
