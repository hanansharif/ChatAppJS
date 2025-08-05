import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Image, StyleSheet, Modal } from 'react-native';
import { Ionicons, AntDesign } from '@expo/vector-icons'; // Assuming you use AntDesign for icons
import blockedUsersData from '../assets/data/blockedUsers.json'; // Assuming your blocked users data is here
import { useFocusEffect } from '@react-navigation/native';
import { db } from '../firebase';
import { collection, getDocs, setDoc, doc, deleteDoc, updateDoc, arrayUnion } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUser } from '../UserContext';

const BlockedUsersScreen = ({ navigation }) => {
    const [blockedUsers, setBlockedUsers] = useState([]);
    const [unblockModalVisible, setUnblockModalVisible] = useState(false);
    const [userToUnblock, setUserToUnblock] = useState(null);
    const [confirmationModalVisible, setConfirmationModalVisible] = useState(false);
    const [confirmationMessage, setConfirmationMessage] = useState('');
    const [confirmationIcon, setConfirmationIcon] = useState(null);
    const [unblockingUser, setUnBlockingUser] = useState(false);
    const [selectedUserEmail, setSelectedUserEmail] = useState(null);
    const [selectedUserFullName, setSelectedUserFullName] = useState(null);
    const [selectedUserProfileImage, setSelectedUserProfileImage] = useState(null);

    const { user, refreshUser } = useUser();

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const snapshot = await getDocs(collection(db, 'users', user.email, 'blocked_users'));
                const users = [];

                snapshot.forEach(doc => {
                    const userData = doc.data();
                    const otherUserEmail = doc.id;
                    users.push({ id: otherUserEmail, ...userData });
                });
                setBlockedUsers(users);
                // setFilteredUsers(users);
            } catch (error) {
                console.log('Error fetching users:', error);
            }
        };
        fetchUsers();
        const unsubscribe = navigation.addListener('focus', fetchUsers);
        return unsubscribe;
    }, [user?.email]);

    const handleUnblockUser = (targetUser) => {
        setSelectedUserEmail(targetUser.id);
        setSelectedUserFullName(targetUser.fullName);
        setSelectedUserProfileImage(targetUser.profileImage);
        setUnblockModalVisible(true);
    };

    const confirmUnblockUser = async () => {
        setUnBlockingUser(true);

        try {
            await deleteDoc(doc(db, 'users', user.email, 'blocked_users', selectedUserEmail));
            // await deleteDoc(doc(db, 'users', selectedUserEmail, 'friends', user.email));
            // setFilteredUsers(prevUsers => prevUsers.filter(u => u.id !== selectedUserEmail));
            setBlockedUsers(prevUsers => prevUsers.filter(u => u.id !== selectedUserEmail));
            setUnblockModalVisible(false);
            setConfirmationIcon(<AntDesign name="smileo" size={60} color="#4CAF50" />); // Use a success icon
            setConfirmationMessage(`User unblocked successfully.`);
            setConfirmationModalVisible(true);
        } catch (error) {
            console.error('Error while sending friend request:', error);
            Alert.alert('Error', 'Failed to send friend request.');
        } finally {
            setUnBlockingUser(false);
        }
        // setFilteredUsers(filteredUsers.filter(user => user.id !== selectedUser.id)); // Remove user

        // if (userToUnblock) {
        // setBlockedUsers(blockedUsers.filter(blockedUser => blockedUser.id !== userToUnblock.id));

        // setUserToUnblock(null);
        // }
    };

    const closeConfirmationModal = () => {
        setConfirmationModalVisible(false);
        setConfirmationMessage('');
        setConfirmationIcon(null);
    };

    const renderItem = ({ item }) => (
        <View style={styles.userItem}>
            <Image source={{ uri: item.profileImage }} style={styles.userImage} />
            <View style={styles.userInfo}>
                <Text style={styles.userName}>{item.fullName}</Text>
            </View>
            <TouchableOpacity
                onPress={() => handleUnblockUser(item)}
                style={styles.unblockButton}
                disabled={unblockingUser}
            >
                <Text style={styles.unblockButtonText}>Unblock</Text>
            </TouchableOpacity>
        </View>
    );

    return (
        <View style={styles.container}>
            {blockedUsers.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>No users are blocked.</Text>
                </View>
            ) : (
                <>
                    <Text style={styles.description}>
                        Users you have blocked will appear here. Tap 'Unblock' to allow them to interact with you again.
                    </Text>
                    <FlatList
                        data={blockedUsers}
                        keyExtractor={(item) => item.id}
                        renderItem={renderItem}
                    />
                </>
            )}

            {/* Unblock Confirmation Modal */}
            <Modal
                visible={unblockModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setUnblockModalVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setUnblockModalVisible(false)}
                >
                    <View style={styles.confirmationModal}>
                        <Text style={styles.modalText}>Unblock {userToUnblock?.name} ?</Text>
                        <View style={styles.modalButtons}>
                            <TouchableOpacity onPress={() => setUnblockModalVisible(false)} style={styles.modalButtonCancel} disabled={unblockingUser}>
                                <Text style={styles.modalButtonText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={confirmUnblockUser} style={styles.modalButtonOk} disabled={unblockingUser}>
                                <Text style={styles.withdrawModalButtonText}>{unblockingUser ? 'Unblocking...' : 'Unblock'}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* Unblock Success Confirmation Modal */}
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
                        <TouchableOpacity onPress={closeConfirmationModal} style={styles.modalButtonOkay}>
                            <Text style={styles.confirmationModalButtonText}>Okay</Text>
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
        backgroundColor: '#fff',
        paddingTop: 20,
        // paddingHorizontal: 15,
    },
    description: {
        fontSize: 14,
        color: '#666',
        marginBottom: 15,
        textAlign: 'center',
    },
    userItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#ddd',
        justifyContent: 'space-between',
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
    unblockButton: {
        backgroundColor: 'lightgray',
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 5,
        marginHorizontal: 5,
    },
    unblockButtonText: {
        color: '#333',
        fontWeight: 'bold',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 16,
        color: '#888',
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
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
        textAlign: 'center',
    },
    modalButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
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
        justifyContent: 'center', // Add this line!
    },
    modalButtonOk: {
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

export default BlockedUsersScreen;