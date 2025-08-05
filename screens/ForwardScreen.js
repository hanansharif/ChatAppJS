import React, { useState } from 'react';
import { View, Text, FlatList, Image, StyleSheet, Platform, TouchableOpacity, Modal } from 'react-native';
import forwardUsersData from '../assets/data/blockedUsers.json';
import { AntDesign, Feather } from '@expo/vector-icons';
// import { useRoute } from '@react-navigation/native'; // Import useRoute if you need route params

const ForwardScreen = ({ route, navigation }) => {
    const [forwardUsers, setForwardUsers] = useState(forwardUsersData);
    const [selectedUserIds, setSelectedUserIds] = useState([]);
    const [isSelectMode, setIsSelectMode] = useState(false);
    const [confirmationModalVisible, setConfirmationModalVisible] = useState(false);
    const [confirmationMessage, setConfirmationMessage] = useState('');
    // const { message } = route.params; // Get the message from route.params

    const enterSelectMode = (userId) => {
        setIsSelectMode(true);
        setSelectedUserIds([userId]);
    };

    const exitSelectMode = () => {
        setIsSelectMode(false);
        setSelectedUserIds([]);
    };

    const toggleSelectItem = (userId) => {
        if (selectedUserIds.includes(userId)) {
            setSelectedUserIds(selectedUserIds.filter(id => id !== userId));
        } else {
            setSelectedUserIds([...selectedUserIds, userId]);
        }
    };

    const handleForward = () => {
        if (selectedUserIds.length > 0) {
            // In a real app, you'd send the message to the selected users here.
            // You might use a function to send the message, and update the UI accordingly.

            // For demonstration, we'll just show a confirmation message.
            const selectedUsers = forwardUsers.filter(user => selectedUserIds.includes(user.id));
            const recipientNames = selectedUsers.map(user => user.name).join(', ');
            setConfirmationMessage(`Message sent to ${recipientNames}`);
            setConfirmationModalVisible(true);
            navigation.navigate('ChatTabs');
            // Clear selection after forwarding
            exitSelectMode();
        } else {
            setConfirmationMessage('No users selected to forward the message to.');
            setConfirmationModalVisible(true);
        }
    };

    const renderItem = ({ item }) => {
        const isSelected = selectedUserIds.includes(item.id);
        return (
            <TouchableOpacity
                style={[
                    styles.userItem,
                    isSelected && styles.selectedChatItem, // Apply selected style
                ]}
                onPress={() => {
                    if (isSelectMode) {
                        toggleSelectItem(item.id);
                    } else {
                        enterSelectMode(item.id); //start select mode
                    }
                }}
                onLongPress={() => !isSelectMode && enterSelectMode(item.id)} // Long press to enter select mode
            >
                <Image source={{ uri: item.image }} style={styles.userImage} />
                <View style={styles.userInfo}>
                    <Text style={styles.userName}>{item.name}</Text>
                </View>
                {isSelectMode && isSelected && <AntDesign name="checkcircle" size={20} color="#5cb85c" />}
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>


            {forwardUsers.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>No friends to forward.</Text>
                </View>
            ) : (
                <>
                    <View style={styles.selectHeader}>
                        <TouchableOpacity onPress={exitSelectMode}>
                            <AntDesign name="close" size={24} color="#fff" />
                        </TouchableOpacity>
                        <Text style={styles.selectHeaderText}>{selectedUserIds.length} Selected</Text>
                        <View style={{ flexDirection: 'row' }}>
                            <TouchableOpacity
                                onPress={handleForward}
                                style={{ marginLeft: 20, backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 25 }}
                            >
                                <Text style={styles.sendText}>Forward</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                    <FlatList
                        data={forwardUsers}
                        keyExtractor={(item) => item.id}
                        renderItem={renderItem}
                    />
                </>
            )}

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
                        {/* You can customize this modal  */}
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
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        padding: 20,
        paddingTop: Platform.OS === 'ios' ? 60 : 20,
        borderBottomWidth: 1,
        borderBottomColor: '#ddd',
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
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
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 16,
        color: '#888',
    },
    selectHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
        paddingTop: Platform.OS === 'ios' ? 60 : 20,
        paddingBottom: 15,
        backgroundColor: '#3498db',
        borderBottomWidth: 1,
        borderBottomColor: '#2980b9',
        justifyContent: 'space-between',
    },
    selectHeaderText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#fff',
    },
    sendText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#3498db',
    },
    selectedChatItem: {
        backgroundColor: '#e0f7fa',
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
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
    },
    modalButtonOkay: {
        backgroundColor: 'gray',
        padding: 10,
        borderRadius: 5,
        alignItems: 'center',
        justifyContent: 'center',
    },
    confirmationModalButtonText: {
        color: '#fff',
        fontWeight: 'bold',
    },
});

export default ForwardScreen;
