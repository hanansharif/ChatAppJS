import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, FlatList, TouchableOpacity, Image, StyleSheet, Modal, TextInput, Keyboard, Platform } from 'react-native';
import { Ionicons, AntDesign, Feather } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import moment from 'moment';
import {
    Menu,
    MenuOptions,
    MenuOption,
    MenuTrigger,
    MenuProvider,
} from 'react-native-popup-menu';
import chatsData from '../assets/data/chats.json';
// import currentUser from '../assets/data/currentUser.json';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUser } from '../UserContext';
const chatAIData = {
    id: 'chat-ai',
    name: 'Chat AI',
    lastMessage: 'Ask me anything!',
    time: 'Now',
    image: require('../assets/images/ai.jpeg'), // Replace with your Chat AI image URL
    isRead: true, // Or false, depending on your logic
};
import { db } from '../firebase'; // Your Firebase config
import { collection, query, where, writeBatch, getDocs, getDoc, doc, deleteDoc, updateDoc, onSnapshot, setDoc, arrayRemove, arrayUnion } from 'firebase/firestore';
import { serverTimestamp } from "firebase/firestore";
async function markChatDeleted(chatID) {
    const chatRef = doc(db, "chats", chatID);
    try {
        await setDoc(chatRef, {
            deleted: true,
            deletedAt: serverTimestamp(),
        }, { merge: true });
        console.log("Chat marked as deleted:", chatID);
    } catch (error) {
        console.error("Error marking chat deleted:", error);
    }
}

const ChatListScreen = ({ navigation }) => {
    const [dropdownVisible, setDropdownVisible] = useState(false);
    const [selectedChatID, setSelectedChatID] = useState('');
    const [blockModalVisible, setBlockModalVisible] = useState(false);
    const [requestModalVisible, setRequestModalVisible] = useState(false);
    const [isSearchVisible, setIsSearchVisible] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [filteredChats, setFilteredChats] = useState(chats);
    const [confirmationModalVisible, setConfirmationModalVisible] = useState(false);
    const [confirmationMessage, setConfirmationMessage] = useState('');
    const [confirmationIcon, setConfirmationIcon] = useState(null);
    const [chats, setChats] = useState([]);
    const [selectedChatIds, setSelectedChatIds] = useState([]);
    const [isSelectMode, setIsSelectMode] = useState(false);
    const [chatList, setChatList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const { user, refreshUser } = useUser();
    const [selectedUserEmail, setSelectedUserEmail] = useState(null);
    const [selectedChat, setSelectedChat] = useState(null);
    const [selectedUserFullName, setSelectedUserFullName] = useState(null);
    const [selectedUserProfileImage, setSelectedUserProfileImage] = useState(null);

    useEffect(() => {
        const state = navigation.getState();
        const routes = state.routes;
        const prevRoute = routes[routes.length - 2];

        if (prevRoute?.name === 'SignUpScreen') {
            console.log('Skipping fetchChats after sign-up');
            return;
        }

        if (!user?.email) return;

        const fetchChats = async () => {
            try {
                // const currentUser = user;
                if (!user?.email) {
                    setLoading(false);
                    return;
                }

                const chatsRef = collection(db, 'chats');
                const q = query(chatsRef, where('participants', 'array-contains', user?.email));
                // const q = query(
                //     chatsRef,
                //     where('participants', 'array-contains', user.email),
                //     where('deleted', '!=', true)
                // );
                const querySnapshot = await getDocs(q);

                const chatsData = await Promise.all(
                    querySnapshot.docs.map(async (chatDoc) => {
                        const chat = chatDoc.data();
                        const isRead = chat.readBy?.includes(user.email) || false;
                        const chatId = chatDoc.id;

                        // Find the other user's email
                        const otherEmail = chat.participants.find(email => email !== user.email);

                        let fullName = 'Unknown';
                        let profileImage = null;
                        let language = 'es';

                        if (otherEmail) {
                            // Fetch other user's profile
                            const otherUserRef = doc(db, 'users', otherEmail);
                            const otherUserSnap = await getDoc(otherUserRef);

                            if (otherUserSnap.exists()) {
                                const otherUserData = otherUserSnap.data();
                                // console.log('Fetched otherUserSnap.exists():', otherUserSnap.exists());
                                // console.log('Raw user data:', otherUserData); 
                                fullName = otherUserData.fullName || 'Unknown';
                                profileImage = otherUserData.profileImage || null;
                                language = otherUserData.language || 'es';
                            }
                        }
                        // console.log('hahaha');

                        return {
                            id: chatId,
                            ...chat,
                            email: otherEmail,
                            fullName: fullName,
                            profileImage: profileImage,
                            language: language,
                            isRead
                        };
                    })
                );
                // setChats(chatsData.filter(chat => !chat.id.includes('chat-ai')));
                setChats(
                    chatsData.filter(
                        chat => !chat.id.includes('chat-ai') && chat.deleted !== true
                    )
                );
                setLoading(false);
            } catch (error) {
                console.error('Error fetching chats:', error);
                setError('Failed to fetch chats.');
                setLoading(false);
            }
        };

        fetchChats();
        const chatsRef = collection(db, 'chats');
        const q = query(chatsRef, where('participants', 'array-contains', user?.email));

        const unsubscribeListener = onSnapshot(q, async (querySnapshot) => {
            const updatedChats = await Promise.all(
                querySnapshot.docs.map(async (chatDoc) => {
                    const chat = chatDoc.data();
                    const isRead = chat.readBy?.includes(user.email) || false;
                    const chatId = chatDoc.id;

                    const otherEmail = chat.participants.find(email => email !== user.email);

                    let fullName = 'Unknown';
                    let profileImage = null;
                    let language = 'es';

                    if (otherEmail) {
                        const otherUserRef = doc(db, 'users', otherEmail);
                        const otherUserSnap = await getDoc(otherUserRef);

                        if (otherUserSnap.exists()) {
                            const otherUserData = otherUserSnap.data();
                            fullName = otherUserData.fullName || 'Unknown';
                            profileImage = otherUserData.profileImage || null;
                            language = otherUserData.language || 'es';
                        }
                    }

                    return {
                        id: chatId,
                        ...chat,
                        email: otherEmail,
                        fullName,
                        profileImage,
                        language,
                        isRead
                    };
                })
            );

            setChats(
                updatedChats.filter(
                    chat => !chat.id.includes('chat-ai') && chat.deleted !== true
                )
            );
        });

        const unsubscribeFocus = navigation.addListener('focus', fetchChats);

        // Cleanup function
        return () => {
            unsubscribeListener();
            unsubscribeFocus();
        };
    }, [user?.email, navigation]); // Depend on contextUser for potential re-fetch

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

    useEffect(() => {
        if (searchText) {
            const filtered = chats.filter(user =>
                user.name.toLowerCase().includes(searchText.toLowerCase()) ||
                user.lastMessage.toLowerCase().includes(searchText.toLowerCase())
            );
            setFilteredChats(filtered);
        } else {
            setFilteredChats(chats);
        }
    }, [searchText, chats]); // Re-filter when searchText or chats change

    const markChatAsRead = async (chatId) => {
        try {
            const chatRef = doc(db, 'chats', chatId);
            await updateDoc(chatRef, {
                readBy: arrayUnion(user.email)
            });
        } catch (error) {
            console.error('Error marking chat as read:', error);
        }
    };

    const toggleSearch = () => {
        setIsSearchVisible(!isSearchVisible);
        setSearchText(''); // Clear search text when toggling
        Keyboard.dismiss(); // Hide the keyboard when toggling search visibility
    };

    const handleDeleteChat = async (user) => {
        await setSelectedChatID(user.id);
        console.log(user.id);
        console.log(selectedChatID);
        setRequestModalVisible(true);
    };

    const deleteChat = async () => {
        // setFilteredChats(filteredChats.filter(user => user.id !== selectedUser.id));
        console.log('Later', selectedChatID);
        await markChatDeleted(selectedChatID);

        setRequestModalVisible(false);
        setConfirmationIcon(<AntDesign name="delete" size={60} color="#F44336" />); // Set icon
        setConfirmationMessage("Chat deleted successfully."); // Set message
        setConfirmationModalVisible(true); // Show modal
    };

    const handleBlockUser = (user) => {
        setSelectedChat(user.id);
        setSelectedUserEmail(user.email);
        setSelectedUserFullName(user.fullName);
        setSelectedUserProfileImage(user.profileImage);
        setBlockModalVisible(true);
    };

    const confirmBlockUser = async () => {
        // setFilteredChats(filteredChats.filter(user => user.id !== selectedUser.id));
        try {
            await deleteDoc(doc(db, 'users', user.email, 'friends', selectedUserEmail));
            await deleteDoc(doc(db, 'users', selectedUserEmail, 'friends', user.email));
            await deleteDoc(doc(db, 'chats', selectedChat));
            const currentUserBlocksRef = collection(db, 'users', user.email, 'blocked_users');
            await setDoc(doc(currentUserBlocksRef, selectedUserEmail), {
                blockedAt: new Date(),
                fullName: selectedUserFullName,
                profileImage: selectedUserProfileImage,

            });
            // setFilteredUsers(prevUsers => prevUsers.filter(u => u.id !== selectedUserEmail));
            // setUsersList(prevUsers => prevUsers.filter(u => u.id !== selectedUserEmail));
            setBlockModalVisible(false);
            setConfirmationIcon(<AntDesign name="frowno" size={60} color="#F44336" />); // Set icon
            setConfirmationMessage("User Blocked successfully."); // Set message
            setConfirmationModalVisible(true); // Show modal
        } catch (error) {
            console.error('Error while blocking user:', error);
            Alert.alert('Error', 'Failed to block user.');
        }
    };

    const handleOpenChat = async (user) => {
        if (isSelectMode) {
            toggleSelectItem(user.id);
            return;
        }
        // const updatedChats = chats.map(chat =>
        //     chat.id === user.id && !chat.isRead ? { ...chat, isRead: true } : chat
        // );
        // setChats(updatedChats);
        if (!user.isRead) {
            await markChatAsRead(user.id);
        }
        // console.log(user.id);
        navigation.navigate('ChatScreen', {
            userEmail: user.email,
            userName: user.fullName,
            userImage: user.profileImage,
            userLang: user.language
        });
    };

    const enterSelectMode = (chatId) => {
        setIsSelectMode(true);
        setSelectedChatIds([chatId]);
    };

    const exitSelectMode = () => {
        setIsSelectMode(false);
        setSelectedChatIds([]);
    };

    const toggleSelectItem = (chatId) => {
        if (selectedChatIds.includes(chatId)) {
            setSelectedChatIds(selectedChatIds.filter(id => id !== chatId));
        } else {
            setSelectedChatIds([...selectedChatIds, chatId]);
        }
    };

    const handleBulkDelete = async () => {
        if (selectedChatIds.length > 0) {
            // const updatedChats = chats.filter(chat => !selectedChatIds.includes(chat.id));
            for (const chatID of selectedChatIds) {
                await markChatDeleted(chatID);
            }
            // setChats(updatedChats);
            // setFilteredChats(updatedChats);


            exitSelectMode(); // Exit select mode after deletion
            setConfirmationIcon(<AntDesign name="delete" size={60} color="#F44336" />);
            setConfirmationMessage(`${selectedChatIds.length} chat(s) deleted successfully.`);
            setConfirmationModalVisible(true);
        }
    };

    const markChatsAsRead = async (chatIds) => {
        try {
            const batch = writeBatch(db);

            chatIds.forEach(chatId => {
                const chatRef = doc(db, 'chats', chatId);
                batch.update(chatRef, {
                    readBy: arrayUnion(user.email)
                });
            });

            await batch.commit();
            return true;
        } catch (error) {
            console.error('Error marking chats as read:', error);
            return false;
        }
    };

    const handleBulkMarkAsRead = async () => {
        if (selectedChatIds.length === 0) return;

        try {
            // Update Firestore
            const success = await markChatsAsRead(selectedChatIds);

            if (success) {
                // Update local state
                setChats(prevChats =>
                    prevChats.map(chat =>
                        selectedChatIds.includes(chat.id)
                            ? { ...chat, isRead: true }
                            : chat
                    )
                );

                // Show confirmation
                setConfirmationIcon(<Ionicons name="checkmark-done" size={60} color="#4CAF50" />);
                setConfirmationMessage(`${selectedChatIds.length} chat(s) marked as read`);
                setConfirmationModalVisible(true);

                exitSelectMode();
            }
        } catch (error) {
            console.error('Error in bulk mark as read:', error);
            Alert.alert('Error', 'Failed to mark chats as read');
        }
    };

    const renderChatItem = ({ item }) => {
        const isSelected = selectedChatIds.includes(item.id);
        return (
            <TouchableOpacity
                style={[
                    styles.chatItem,
                    !item.isRead && styles.unreadChatItem,
                    isSelected && styles.selectedChatItem, // Apply selected style
                ]}
                onPress={() => handleOpenChat(item)}
                onLongPress={() => !isSelectMode && enterSelectMode(item.id)}
            >
                <Image source={{ uri: item.profileImage }} style={styles.chatImage} />
                <View style={styles.chatInfo}>
                    <Text style={[styles.name, !item.isRead && styles.unreadName]}>{item.fullName}</Text>
                    <Text style={styles.lastMessage}>{item.lastMessage}</Text>
                </View>
                <Text style={styles.time}>{item.lastMessageTime ? moment(item.lastMessageTime.toDate()).format('h:mm A') : ''}</Text>
                <View style={styles.iconContainer}>
                    {!isSelectMode && (
                        <Menu>
                            <MenuTrigger>
                                <Ionicons name="ellipsis-vertical" size={24} color="#666" style={styles.icon} />
                            </MenuTrigger>
                            <MenuOptions style={styles.menuOptions}>
                                <MenuOption onSelect={() => handleDeleteChat(item)} style={styles.menuOption}>
                                    <Text style={styles.menuOptionText}>Delete Chat</Text>
                                </MenuOption>
                                <MenuOption onSelect={() => handleBlockUser(item)} style={styles.menuOption}>
                                    <Text style={styles.menuOptionText}>Block User</Text>
                                </MenuOption>
                            </MenuOptions>
                        </Menu>
                    )}
                    {!item.isRead && !isSelected && <View style={styles.unreadDot} />}
                    {isSelectMode && isSelected && <AntDesign name="checkcircle" size={20} style={{ marginStart: 5 }} color="#5cb85c" />}
                </View>
            </TouchableOpacity>
        );
    };

    const handleBulkDeleteConfirmation = () => {
        // setRequestModalVisible(false);
        handleBulkDelete();
    };

    const menuProviderRef = useRef(null);

    useFocusEffect(
        useCallback(() => {
            return () => {
                menuProviderRef.current?.closeMenu();
                exitSelectMode();
            };
        }, [])
    );

    return (
        <MenuProvider ref={menuProviderRef}>
            <View style={styles.container}>
                {isSelectMode ? (
                    <View style={styles.selectHeader}>
                        <TouchableOpacity onPress={exitSelectMode}>
                            <AntDesign name="close" size={24} color="#fff" />
                        </TouchableOpacity>
                        <Text style={styles.selectHeaderText}>{selectedChatIds.length} Selected</Text>
                        <View style={{ flexDirection: 'row' }}>
                            <View style={{ flexDirection: 'row' }}>
                                <TouchableOpacity onPress={handleBulkMarkAsRead} style={{ marginLeft: 20 }} disabled={selectedChatIds.length === 0}>
                                    <Ionicons name="mail-open-outline" size={24} color={selectedChatIds.length > 0 ? "#fff" : "#aaa"} />
                                </TouchableOpacity>
                                <TouchableOpacity
                                    onPress={() => {
                                        if (selectedChatIds.length > 0) {
                                            // setRequestModalVisible(true);
                                            handleBulkDeleteConfirmation();
                                        } else {
                                            // Optionally provide feedback that no items are selected
                                            setConfirmationIcon(<AntDesign name="exclamationcircleo" size={60} color="#FFA000" />);
                                            setConfirmationMessage("No chats selected for deletion.");
                                            setConfirmationModalVisible(true);
                                        }
                                    }}
                                    style={{ marginLeft: 20 }}
                                >
                                    <AntDesign name="delete" size={24} color={selectedChatIds.length > 0 ? "#fff" : "#aaa"} />
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                ) : (
                    <>
                        {!isSearchVisible ? (
                            <>
                                <View style={styles.header}>
                                    <View style={styles.headerContent}>
                                        <Text style={styles.headerTitle}>Chats</Text>
                                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                            <TouchableOpacity onPress={toggleSearch}>
                                                <Feather name="search" size={24} color="#666" />
                                            </TouchableOpacity>
                                            <TouchableOpacity onPress={() => setDropdownVisible(true)} style={styles.buttonGap}>
                                                <Image source={{ uri: user?.profileImage }} style={styles.profileImage} />
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                </View>
                                <TouchableOpacity
                                    style={[styles.chatItem, !chatAIData.isRead && styles.unreadChatItem]}
                                    onPress={() => navigation.navigate('ChatBotScreen', {
                                        userName: chatAIData.name,
                                        userEmail: chatAIData.id,
                                        userImage: Image.resolveAssetSource(chatAIData.image).uri
                                    })}
                                >
                                    <Image source={chatAIData.image} style={styles.chatImage} />
                                    <View style={styles.chatInfo}>
                                        <Text style={[styles.name, !chatAIData.isRead && styles.unreadName]}>
                                            {chatAIData.name}
                                        </Text>
                                        {/* <Text style={styles.lastMessage}>{chatAIData.lastMessage}</Text> */}
                                    </View>
                                    {/* <Text style={styles.time}>{chatAIData.time}</Text> */}
                                </TouchableOpacity>
                            </>
                        ) : (
                            <>
                                <View style={styles.header}>
                                    <View style={styles.searchContainer}>
                                        <TextInput
                                            style={styles.searchBar}
                                            placeholder="Search..."
                                            onChangeText={setSearchText}
                                            value={searchText}
                                            autoFocus={true}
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
                                </View>
                            </>
                        )}
                    </>
                )}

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
                    data={filteredChats}
                    keyExtractor={(item) => item.id}
                    renderItem={renderChatItem}
                />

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
                            <Text style={styles.modalText}>
                                {selectedChatIds.length > 1
                                    ? `Delete ${selectedChatIds.length} chats?`
                                    : 'Delete this chat?'}
                            </Text>
                            <View style={styles.modalButtons}>
                                <TouchableOpacity onPress={() => setRequestModalVisible(false)} style={styles.modalButtonCancel}>
                                    <Text style={styles.modalButtonText}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    onPress={deleteChat}
                                    // () => {
                                    // selectedChatIds.length > 0 ? handleBulkDeleteConfirmation : deleteChat
                                    // deleteChat
                                    // }}
                                    style={styles.modalButtonWithdraw}
                                >
                                    <Text style={styles.withdrawModalButtonText}>Delete</Text>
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
                            <Text style={styles.modalText}>Block {selectedChatID?.name}?</Text>
                            <View style={styles.modalButtons}>
                                <TouchableOpacity onPress={() => setBlockModalVisible(false)} style={styles.modalButtonCancel}>
                                    <Text style={styles.modalButtonText}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity onPress={confirmBlockUser} style={styles.modalButtonWithdraw}>
                                    <Text style={styles.withdrawModalButtonText}>Block</Text>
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
        </MenuProvider>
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
        alignItems: 'center', // Align items vertically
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
    chatItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#ddd',
    },
    chatImage: {
        width: 50,
        height: 50,
        borderRadius: 25,
        marginRight: 15,
    },
    chatInfo: {
        flex: 1,
    },
    unreadChatItem: {
        backgroundColor: '#f0f8ff', // Example: light blue for unread
    },
    unreadName: {
        fontWeight: 'bold',
        color: '#000', // Example: make unread name black
    },
    name: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    lastMessage: {
        color: '#666',
    },
    time: {
        color: '#aaa',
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
    iconContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    icon: {
        marginHorizontal: 10,
    },
    menuOptions: {
        backgroundColor: '#fff',
        borderRadius: 8,
        padding: 10,
        elevation: 5,
    },
    menuOption: {
        paddingVertical: 8,
        paddingHorizontal: 8,
    },
    menuOptionText: {
        fontSize: 16,
        color: '#333',
        flex: 1,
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
    selectHeaderIcon: {
        marginHorizontal: 15,
    },
    selectedChatItem: {
        backgroundColor: '#e0f7fa', // Example: highlight selected item
    },
    selectHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
        paddingTop: Platform.OS === 'ios' ? 60 : 20,
        paddingBottom: 15,
        backgroundColor: '#3498db', // Example select header color
        borderBottomWidth: 1,
        borderBottomColor: '#2980b9',
        justifyContent: 'space-between',
    },
    selectHeaderText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#fff',
    },
    unreadDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#007AFF', // Blue dot
        marginLeft: 5,
    },
});

export default ChatListScreen;