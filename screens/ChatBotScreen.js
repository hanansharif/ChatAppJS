import React, { useState, useCallback, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, SafeAreaView, Platform, Alert } from 'react-native';
import {
    GiftedChat,
    Day,
    InputToolbar,
    Send,
    Bubble,
} from 'react-native-gifted-chat';
import { ImageBackground } from 'react-native';
import { IconButton } from 'react-native-paper';
import { useUser } from '../UserContext';
import { db } from '../firebase'; // Assuming you have your Firebase config in firebaseConfig.js
import { collection, getDocs, setDoc, doc, updateDoc, arrayUnion, getDoc, addDoc, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { chatBot } from './chatBot';
const ChatScreen = ({ route, navigation }) => {
    const { user } = useUser();
    const { userEmail, userName, userImage } = route.params;
    const [messages, setMessages] = useState([]);
    const [text, setText] = useState('');

    const handleSendToChatbot = async (messageToSend) => {
        const userMessage = messageToSend.text;
        const botReply = await chatBot(userMessage);

        const userMsgObj = {
            _id: Date.now().toString(),
            text: userMessage,
            createdAt: new Date(),
            user: { _id: 'user' },
        };

        const botMsgObj = {
            _id: (Date.now() + 1).toString(),
            text: botReply || 'Sorry, I could not generate a reply.',
            createdAt: new Date(),
            user: { _id: 'bot', name: 'AI' },
        };

        handleSendMessage([botMsgObj, userMsgObj]);
    };

    const generateChatId = (userEmail1, userEmail2) => {
        const sortedEmails = [userEmail1, userEmail2].sort();
        return sortedEmails.join('_');
    };

    const createOrGetChat = async (currentUserEmail, otherUserEmail, currentUserName, otherUserName, otherUserImage) => {
        try {
            const chatId = generateChatId(currentUserEmail, otherUserEmail);
            const chatDocRef = doc(collection(db, 'chats'), chatId);
            const chatDocSnapshot = await getDoc(chatDocRef);

            if (chatDocSnapshot.exists()) {
                return chatId;
            } else {
                await setDoc(chatDocRef, {
                    participants: [currentUserEmail, otherUserEmail],
                    createdAt: new Date(),
                });

                await addDoc(collection(db, 'chats', chatId, 'messages'), {
                    _id: 1,
                    text: `Conversation started with ${otherUserName}`,
                    createdAt: new Date(),
                    user: {
                        _id: currentUserEmail,
                        name: currentUserName,
                        avatar: '',
                    },
                });

                return chatId;
            }
        } catch (error) {
            console.error('Error creating/getting chat:', error);
            return null;
        }
    };

    const fetchMessages = async (chatId) => {
        try {
            const messagesRef = collection(db, 'chats', chatId, 'messages');
            const messagesSnapshot = await getDocs(messagesRef);

            const fetchedMessages = messagesSnapshot.docs.map((doc) => ({
                _id: doc.id,
                text: doc.data().text,
                createdAt: doc.data().createdAt?.toDate() || new Date(),
                user: doc.data().user,
            }));

            setMessages(fetchedMessages.reverse());
        } catch (error) {
            console.error('Error fetching messages:', error);
        }
    };

    const handleSendMessage = async (message) => {
        try {
            const chatId = generateChatId(user.email, userEmail); // Replace with actual user emails!
            const messagesRef = collection(db, 'chats', chatId, 'messages');

            await addDoc(messagesRef, message);
            setMessages(previousMessages => GiftedChat.append(previousMessages, message));
            const chatDocRef = doc(db, 'chats', chatId);
            await updateDoc(chatDocRef, {
                lastMessage: message.text,
                lastMessageTime: message.createdAt,
            });

        } catch (error) {
            console.error('Error sending message to Firestore:', error);
            Alert.alert('Error', 'Failed to send message.');
        }
    };

    useEffect(() => {
        const loadChat = async () => {
            const chatId = await createOrGetChat(user.email, userEmail, user.fullName, userName, userImage);
            if (chatId) {
                fetchMessages(chatId);
            }
        };
        if (userEmail) {
            loadChat();
        }
    }, [user.email, userEmail]);

    useEffect(() => {
        setMessages([
            {
                _id: 2,
                text: 'Welcome to the chat 🎉',
                createdAt: new Date(),
                user: {
                    _id: 2,
                    name: userName,
                },
                image: '',
                file: '',
            },
            {
                _id: 1,
                text: 'Hey there! 👋',
                createdAt: new Date(),
                user: {
                    _id: 1,
                    name: 'You',
                },
                image: '',
                file: '',
            },
        ]);
    }, [userName]);

    const onSend = useCallback(async (messages = []) => {
        const [messageToSend] = messages;
        const user = { _id: 1, name: 'You', avatar: '' };

        const userMsg = {
            _id: messageToSend._id,
            text: messageToSend.text,
            createdAt: new Date(),
            user: user,
        };

        console.log('Sending user message:', userMsg.text);
        await handleSendMessage(userMsg);

        try {
            const botText = await chatBot(userMsg.text);
            console.log('Received botText:', botText);

            const botMsg = {
                _id: Date.now().toString(),
                text: botText || 'Sorry, no response from GPT.',
                createdAt: new Date(),
                user: { _id: 2, name: 'AI' },
            };

            await handleSendMessage(botMsg);
        } catch (err) {
            console.error('Bot message failed:', err);
        }
    }, [text]);

    const renderDay = (props) => {
        return (
            <Day
                {...props}
                containerStyle={{
                    alignSelf: 'center',
                    backgroundColor: 'white',
                    borderRadius: 25,
                    paddingHorizontal: 12,
                    paddingVertical: 4,
                    marginVertical: 10,
                }}
                textStyle={{
                    color: '#555',
                    fontSize: 13,
                    fontWeight: '500',
                }}
            />
        );
    };

    const renderSend = (props) => {
        return (
            <Send {...props}>
                <View style={{ flexDirection: 'row' }}>
                    <View style={styles.sendButton}>
                        <IconButton icon="send" size={25} iconColor="#fff" />
                    </View>
                </View>
            </Send>
        );
    };
    const renderBubble = (props) => {
        const { currentMessage } = props;
        const position = currentMessage.user._id === 2 ? 'right' : 'left';
        return (
            <View>
                <Bubble
                    {...props}
                    wrapperStyle={{
                        right: styles.userBubble,
                        left: styles.otherBubble,
                    }}
                    textStyle={{
                        right: styles.userText,
                        left: styles.otherText,
                    }}
                />
            </View>
        );
    };
    return (
        <SafeAreaView style={styles.safeArea}>
            <ImageBackground
                // source={require('../assets/images/az-subtle.png')}
                source={require('../assets/images/brick-wall.png')}
                style={{ flex: 1, backgroundColor: '#fffcff', width: '100%', height: '100%' }}
            // imageStyle={{ resizeMode: 'repeat' }}
            >
                <GiftedChat
                    messages={messages}
                    onSend={onSend}
                    user={{ _id: 1 }}
                    placeholder="Type a message..."
                    alwaysShowSend
                    scrollToBottom
                    text={text}
                    onInputTextChanged={setText}
                    renderSend={renderSend}
                    renderDay={renderDay}
                    renderInputToolbar={(props) => (
                        <InputToolbar
                            {...props}
                            containerStyle={styles.inputToolbar}
                            primaryStyle={{ alignItems: 'center' }}
                        />
                    )}
                    renderBubble={renderBubble}
                    textInputStyle={{
                        backgroundColor: '#fff',
                        borderRadius: 20,
                        padding: 10,
                        margin: 10,
                        marginBottom: 5,
                    }}
                    textInputProps={{
                        placeholderTextColor: '#ccc',
                    }}
                    renderAvatar={() => null}
                />
            </ImageBackground>
        </SafeAreaView >
    );
};

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#f4f4f8',
    },
    inputToolbar: {
        borderTopWidth: 0,
        borderTopColor: '#ddd',
        backgroundColor: '#f2f2f7',
        paddingVertical: 4,
        paddingLeft: 10,
        paddingRight: 5,
    },
    sendButton: {
        backgroundColor: '#007AFF',
        borderRadius: 20,
        height: 35,
        width: 45,
        marginRight: 3,
        paddingLeft: 3,
        alignItems: 'center',
        justifyContent: 'center',
    },
    userBubble: {
        backgroundColor: '#007AFF',
        // backgroundColor: 'lightgreen',
    },
    otherBubble: {
        backgroundColor: '#E5E5EA',
        borderColor: 'lightgray',
        borderWidth: 1,
    },
    userText: {
        color: '#fff',
    },
    otherText: {
        color: '#000',
    },
    textFooterChat: {
        color: 'white',
    },
    buttonFooterChatStop: {
        backgroundColor: 'red',
        padding: 10,
        borderRadius: 25,
        marginLeft: 10,
    },
    durationText: {
        fontSize: 12,
        marginLeft: 8,
    },
    durationTextRight: {
        color: 'rgba(255,255,255,0.8)',
    },
    durationTextLeft: {
        color: 'rgba(0,0,0,0.5)',
    },
});

export default ChatScreen;

