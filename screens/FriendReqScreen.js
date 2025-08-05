import React, { useState, useRef, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, Image, StyleSheet, Modal, NativeSyntheticEvent, NativeScrollEvent, LayoutAnimation, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUser } from '../UserContext';
import { db } from '../firebase';
import { collection, getDocs, deleteDoc, doc, setDoc } from 'firebase/firestore';

const FriendReqScreen = ({ navigation }) => {
    const [dropdownVisible, setDropdownVisible] = useState(false);
    const [receivedRequests, setReceivedRequests] = useState([]);
    const [sentRequests, setSentRequests] = useState([]);
    const [headerTitle, setHeaderTitle] = useState('Friend Requests');
    const receivedRequestsHeightRef = useRef(0); // To store the height of the received requests section
    // const [user, setUser] = useState(null);
    const { user, refreshUser } = useUser();

    useEffect(() => {
        const fetchRequests = async () => {
            if (user?.email) {
                try {
                    const receivedSnapshot = await getDocs(collection(db, 'users', user.email, 'requests_received'));
                    const sentSnapshot = await getDocs(collection(db, 'users', user.email, 'requests_sent'));
                    const sent = [];
                    const received = [];

                    sentSnapshot.forEach(doc => {
                        const userData = doc.data();
                        const email = doc.id;
                        sent.push({ id: email, ...userData });

                    });
                    receivedSnapshot.forEach(doc => {
                        const userData = doc.data();
                        const email = doc.id;
                        received.push({ id: email, ...userData });

                    });

                    setReceivedRequests(received);
                    setSentRequests(sent);
                } catch (error) {
                    console.error('Error fetching friend requests:', error);
                    Alert.alert('Error', 'Failed to fetch friend requests.');
                }
            }
        };
        fetchRequests();
        const unsubscribe = navigation.addListener('focus', fetchRequests);
        return unsubscribe;
    }, [navigation, user?.email]);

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

    const handleCancelSentRequest = async (targetUser) => {
        try {
            await deleteDoc(doc(db, 'users', user.email, 'requests_sent', targetUser.id));
            await deleteDoc(doc(db, 'users', targetUser.id, 'requests_received', user.email));
            setSentRequests(prev => prev.filter(req => req.id !== targetUser.id));
        } catch (error) {
            console.error('Error cancelling request:', error);
            Alert.alert('Error', 'Failed to cancel request.');
        }
    };

    const handleDeleteFriendRequest = async (targetUser) => {
        try {
            await deleteDoc(doc(db, 'users', user.email, 'requests_received', targetUser.id));
            await deleteDoc(doc(db, 'users', targetUser.id, 'requests_sent', user.email));
            setReceivedRequests(prev => prev.filter(req => req.id !== targetUser.id));
        } catch (error) {
            console.error('Error deleting request:', error);
            Alert.alert('Error', 'Failed to delete request.');
        }
    };

    const handleAcceptFriendRequest = async (targetUser) => {
        try {
            await setDoc(doc(db, 'users', user.email, 'friends', targetUser.id), {
                friendSince: new Date(),
                // friendId: request.senderEmail,
                fullName: targetUser.fullName,
                profileImage: targetUser.profileImage,
            });
            await setDoc(doc(db, 'users', targetUser.id, 'friends', user.email), {
                friendSince: new Date(),
                // friendId: user.email,
                fullName: user.fullName,
                profileImage: user.profileImage,
            });
            await deleteDoc(doc(db, 'users', user.email, 'requests_received', targetUser.id));
            await deleteDoc(doc(db, 'users', targetUser.id, 'requests_sent', user.email));
            setReceivedRequests(prev => prev.filter(req => req.id !== targetUser.id));
        } catch (error) {
            console.error('Error accepting request:', error);
            Alert.alert('Error', 'Failed to accept request.');
        }
    };

    const handleScroll = (event) => {
        const offsetY = event.nativeEvent.contentOffset.y + 10;
        // If the scroll offset is greater than or equal to the height of the received requests section, change the header title
        if (offsetY >= receivedRequestsHeightRef.current) {
            setHeaderTitle('Sent Requests');
        } else {
            setHeaderTitle('Friend Requests');
        }
    };

    // Calculate the height of the received requests section after the component mounts
    useEffect(() => {
        if (receivedRequests.length > 0) {
            const itemHeight = 80; // Approximate height of each user item
            const headerHeight = 50; // Approximate height of the header
            receivedRequestsHeightRef.current = receivedRequests.length * itemHeight + headerHeight;
        }
    }, [receivedRequests]);

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>{headerTitle}</Text>
                <TouchableOpacity onPress={() => setDropdownVisible(true)}>
                    <Image source={{ uri: user?.profileImage }} style={styles.profileImage} />
                </TouchableOpacity>
            </View>
            <Modal
                visible={dropdownVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setDropdownVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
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
                data={receivedRequests}
                keyExtractor={(item) => item.senderEmail}
                onScroll={handleScroll}
                scrollEventThrottle={16}
                ListHeaderComponent={receivedRequests.length <= 0 ? <Text style={styles.description}>No friend requests to show.</Text> : null}
                renderItem={({ item }) => (
                    <View style={styles.userItem}>
                        <Image source={{ uri: item.profileImage }} style={styles.userImage} />
                        <View style={styles.userInfo}>
                            <Text style={styles.userName}>{item.fullName}</Text>
                        </View>
                        <View style={styles.buttonContainer}>
                            <TouchableOpacity
                                onPress={() => handleDeleteFriendRequest(item)}
                                style={styles.rejectButton}
                            >
                                <Text style={styles.rejectButtonText}>Delete</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={() => handleAcceptFriendRequest(item)}
                                style={styles.acceptButton}
                            >
                                <Text style={styles.acceptButtonText}>Accept</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}
                ListFooterComponent={
                    <View>
                        <View style={styles.stickyHeader}>
                            <Text style={styles.sectionTitle}>Sent Requests</Text>
                        </View>
                        {sentRequests.length <= 0 && (
                            <Text style={styles.description}>No friend requests sent.</Text>
                        )}
                        <FlatList
                            data={sentRequests}
                            keyExtractor={(item) => item.targetUserEmail}
                            renderItem={({ item }) => (
                                <View style={styles.userItem}>
                                    <Image source={{ uri: item.profileImage }} style={styles.userImage} />
                                    <View style={styles.userInfo}>
                                        <Text style={styles.userName}>{item.fullName}</Text>
                                    </View>
                                    <TouchableOpacity
                                        onPress={() => handleCancelSentRequest(item)}
                                        style={styles.rejectButton}
                                    >
                                        <Text style={styles.rejectButtonText}>Cancel</Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        />
                    </View>
                }
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        paddingTop: Platform.OS === 'ios' ? 60 : 20,
        borderBottomWidth: 1,
        borderBottomColor: '#ddd',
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
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        padding: 10,
        backgroundColor: '#f1f1f1',
        marginTop: 10,
    },
    stickyHeader: {
        backgroundColor: '#f1f1f1',
        padding: 10,
        fontSize: 18,
        fontWeight: 'bold',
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
    buttonContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    acceptButton: {
        backgroundColor: '#007bff',
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 5,
        marginHorizontal: 5,
    },
    rejectButton: {
        backgroundColor: 'lightgray',
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 5,
        marginHorizontal: 5,
    },
    acceptButtonText: {
        color: '#fff',
        fontWeight: 'bold',
    },
    rejectButtonText: {
        color: '#333',
        fontWeight: 'bold',
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-start',
        alignItems: 'flex-end',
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
    description: {
        fontSize: 14,
        color: '#666',
        marginVertical: 15,
        textAlign: 'center',
    },
});

export default FriendReqScreen;