import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, Image, StyleSheet, Modal, Alert, Platform } from 'react-native';
import { Ionicons, AntDesign } from '@expo/vector-icons'; // Assuming you use AntDesign for icons
import deletedChatsData from '../assets/data/deletedChats.json'; // Assuming your blocked users data is here
import { useUser } from '../UserContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db } from '../firebase'; // Your Firebase config
import { collection, query, where, getDocs, getDoc, doc, updateDoc, deleteField, deleteDoc, onSnapshot, setDoc } from 'firebase/firestore';

async function restoreChat(chatID) {
    const chatRef = doc(db, 'chats', chatID);
    try {
        await updateDoc(chatRef, {
            deleted: deleteField(),
            deletedAt: deleteField(),
        });
        console.log("Chat restored by removing deleted fields:", chatID);
    } catch (error) {
        console.error("Error restoring chat:", error);
    }
}

const Bin = ({ navigation }) => {
    const [deletedChats, setDeletedChats] = useState([]);
    const [restoreModalVisible, setRestoreModalVisible] = useState(false);
    const [userToRestore, setUserToRestore] = useState(null);
    const [chatToRestore, setChatToRestore] = useState('');
    const [confirmationModalVisible, setConfirmationModalVisible] = useState(false);
    const [confirmationMessage, setConfirmationMessage] = useState('');
    const [confirmationIcon, setConfirmationIcon] = useState(null);
    const [isDropdownVisible, setIsDropdownVisible] = useState(false);
    const [emptyBinConfirmationVisible, setEmptyBinConfirmationVisible] = useState(false);
    const { user, refreshUser } = useUser();

    // useEffect(() => {
    //     const fetchChats = async () => {
    //         try {
    //             // const currentUser = user;
    //             if (!user?.email) {
    //                 setLoading(false);
    //                 return;
    //             }

    //             const chatsRef = collection(db, 'chats');
    //             const q = query(chatsRef, where('participants', 'array-contains', user.email));
    //             const querySnapshot = await getDocs(q);

    //             const chatsData = await Promise.all(
    //                 querySnapshot.docs.map(async (chatDoc) => {
    //                     const chat = chatDoc.data();
    //                     const chatId = chatDoc.id;

    //                     // Find the other user's email
    //                     const otherEmail = chat.participants.find(email => email !== user.email);

    //                     let fullName = 'Unknown';
    //                     let profileImage = null;

    //                     if (otherEmail) {
    //                         // Fetch other user's profile
    //                         const otherUserRef = doc(db, 'users', otherEmail);
    //                         const otherUserSnap = await getDoc(otherUserRef);

    //                         if (otherUserSnap.exists()) {
    //                             const otherUserData = otherUserSnap.data();
    //                             // console.log('Fetched otherUserSnap.exists():', otherUserSnap.exists());
    //                             // console.log('Raw user data:', otherUserData); 
    //                             fullName = otherUserData.fullName || 'Unknown';
    //                             profileImage = otherUserData.profileImage || null;
    //                             language = otherUserData.language || 'es';
    //                         }
    //                     }
    //                     // console.log('hahaha');

    //                     return {
    //                         id: chatId,
    //                         ...chat,
    //                         email: otherEmail,
    //                         fullName: fullName,
    //                         profileImage: profileImage,
    //                         language: language,
    //                     };
    //                 })
    //             );
    //             // setChats(chatsData.filter(chat => !chat.id.includes('chat-ai')));
    //             setDeletedChats(
    //                 chatsData.filter(
    //                     chat => chat.deleted == true
    //                 )
    //             );
    //             // setLoading(false);
    //         } catch (error) {
    //             console.error('Error fetching chats:', error);
    //             setError('Failed to fetch chats.');
    //             // setLoading(false);
    //         }
    //     };

    //     fetchChats();
    //     const unsubscribe = navigation.addListener('focus', fetchChats);
    //     return unsubscribe;
    // }, [user?.email, navigation]); // Depend on contextUser for potential re-fetch

    useEffect(() => {
        if (!user?.email) return;

        const chatsRef = collection(db, 'chats');
        const q = query(chatsRef, where('participants', 'array-contains', user.email));

        const unsubscribe = onSnapshot(q, async (querySnapshot) => {
            try {
                const chatsData = await Promise.all(
                    querySnapshot.docs.map(async (chatDoc) => {
                        const chat = chatDoc.data();
                        const chatId = chatDoc.id;

                        const otherEmail = chat.participants.find(email => email !== user.email);

                        let fullName = 'Unknown';
                        let profileImage = null;
                        let language = 'en';

                        if (otherEmail) {
                            const otherUserRef = doc(db, 'users', otherEmail);
                            const otherUserSnap = await getDoc(otherUserRef);

                            if (otherUserSnap.exists()) {
                                const otherUserData = otherUserSnap.data();
                                fullName = otherUserData.fullName || 'Unknown';
                                profileImage = otherUserData.profileImage || null;
                                language = otherUserData.language || 'en';
                            }
                        }

                        return {
                            id: chatId,
                            ...chat,
                            email: otherEmail,
                            fullName,
                            profileImage,
                            language,
                        };
                    })
                );

                setDeletedChats(
                    chatsData.filter(chat => chat.deleted === true)
                );

            } catch (error) {
                console.error('Error processing deleted chats snapshot:', error);
                setError('Failed to fetch deleted chats.');
            }
        });

        return () => unsubscribe(); // Cleanup
    }, [user?.email]);


    useEffect(() => {
        const unsubscribe = navigation.addListener('focus', refreshUser);
        return unsubscribe;
    }, [navigation, refreshUser]);

    const emptyBin = async () => {
        if (!user?.email) return;

        try {
            const chatsRef = collection(db, 'chats');
            const q = query(
                chatsRef,
                where('participants', 'array-contains', user.email),
                where('deleted', '==', true)
            );

            const querySnapshot = await getDocs(q);

            const deletePromises = querySnapshot.docs.map(async (chatDoc) => {
                const chatId = chatDoc.id;
                await deleteDoc(doc(db, 'chats', chatId));
                console.log(`Deleted chat: ${chatId}`);
            });

            await Promise.all(deletePromises);
            console.log('Bin emptied successfully.');
        } catch (error) {
            console.error('Error emptying bin:', error);
        }
    };

    const handleEmptyBin = () => {
        setIsDropdownVisible(false);
        setEmptyBinConfirmationVisible(true);
    };

    const confirmEmptyBin = async () => {
        setEmptyBinConfirmationVisible(false);
        // Implement your logic to permanently delete all chats
        // setDeletedChats([]); // For UI update, assuming successful deletion
        await emptyBin();
        setConfirmationIcon(<AntDesign name="delete" size={60} color="#F44336" />); // Use a delete icon
        setConfirmationMessage('Bin emptied successfully.');
        setConfirmationModalVisible(true);
    };

    useEffect(() => {
        navigation.setParams({ toggleDropdown: () => setIsDropdownVisible(!isDropdownVisible) });
    }, [navigation, isDropdownVisible]);

    const handleRestoreChat = async (chat) => {
        // setUserToRestore(chat);
        await setChatToRestore(chat.id);
        console.log(chat.id);
        console.log(chatToRestore);
        setRestoreModalVisible(true);
    };

    const confirmRestoreChat = async () => {
        if (chatToRestore) {
            // setDeletedChats(deletedChats.filter(deletedChat => deletedChat.id !== userToRestore.id));
            console.log('later: ', chatToRestore);
            await restoreChat(chatToRestore);

            setRestoreModalVisible(false);
            setConfirmationIcon(<AntDesign name="smileo" size={60} color="#4CAF50" />); // Use a success icon
            setConfirmationMessage(`Chat restored successfully.`);
            setConfirmationModalVisible(true);
            setUserToRestore(null);
        }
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
                onPress={() => handleRestoreChat(item)}
                style={styles.unblockButton}
            >
                <Text style={styles.unblockButtonText}>Restore</Text>
            </TouchableOpacity>
        </View>
    );

    return (
        <View style={styles.container}>
            {deletedChats.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>No chats are deleted.</Text>
                </View>
            ) : (
                <>
                    <Text style={styles.description}>
                        Deleted chats will appear here. Tap 'Restore' to restore them. They will be permanently deleted after 10 days.
                    </Text>
                    <FlatList
                        data={deletedChats}
                        keyExtractor={(item) => item.id}
                        renderItem={renderItem}
                    />
                </>
            )}

            {/* Empty Bin Confirmation Modal */}
            <Modal
                visible={emptyBinConfirmationVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setEmptyBinConfirmationVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setEmptyBinConfirmationVisible(false)}
                >
                    <View style={styles.confirmationModal}>
                        <Text style={styles.modalText}>Empty all deleted chats?</Text>
                        <View style={styles.modalButtons}>
                            <TouchableOpacity onPress={() => setEmptyBinConfirmationVisible(false)} style={styles.modalButtonCancel}>
                                <Text style={styles.modalButtonText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={confirmEmptyBin} style={styles.modalButtonWithdraw}>
                                <Text style={styles.withdrawModalButtonText}>Empty</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* Restore Confirmation Modal */}
            <Modal
                visible={restoreModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setRestoreModalVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setRestoreModalVisible(false)}
                >
                    <View style={styles.confirmationModal}>
                        <Text style={styles.modalText}>Restore chat?</Text>
                        <View style={styles.modalButtons}>
                            <TouchableOpacity onPress={() => setRestoreModalVisible(false)} style={styles.modalButtonCancel}>
                                <Text style={styles.modalButtonText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={confirmRestoreChat} style={styles.modalButtonOk}>
                                <Text style={styles.restoreModalButtonText}>Restore</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* Restore Success Confirmation Modal */}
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
            <Modal
                visible={isDropdownVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setIsDropdownVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay1}
                    activeOpacity={1}
                    onPress={() => setIsDropdownVisible(false)}
                >
                    <View style={styles.dropdownContainer}>
                        <TouchableOpacity style={styles.dropdownItem} onPress={handleEmptyBin}>
                            <Text style={styles.dropdownText}>Empty Bin</Text>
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
    modalButtonOk: {
        backgroundColor: 'transparent', // Or 'white'
        borderColor: '#4CAF50',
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
    restoreModalButtonText: {
        color: '#4CAF50',
        fontWeight: 'bold',
    },
    modalOverlay1: {
        flex: 1,
        justifyContent: 'flex-start',
        alignItems: 'flex-end',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    dropdownContainer: {
        backgroundColor: 'white',
        borderRadius: 5,
        marginTop: Platform.OS === 'ios' ? 90 : 45, // Adjust based on your header height and position
        marginRight: 30,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 2,
        elevation: 3,
    },
    dropdownItem: {
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    dropdownText: {
        fontSize: 16,
        color: '#333',
    },
});

export default Bin;