import React, { useState, useCallback, useEffect, useRef } from 'react';
import { View, Modal, Image, TouchableOpacity, Text, StyleSheet, SafeAreaView, Platform, Alert } from 'react-native';
import {
    GiftedChat,
    Day,
    InputToolbar,
    Send,
    Bubble,
} from 'react-native-gifted-chat';
import { ImageBackground } from 'react-native';
import { IconButton } from 'react-native-paper';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import * as ImagePicker from 'expo-image-picker';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Audio } from 'expo-av';
import { Animated } from 'react-native';
// import firestore from '@react-native-firebase/firestore';
import { useUser } from '../UserContext';
import { db } from '../firebase'; // Assuming you have your Firebase config in firebaseConfig.js
import { collection, getDocs, setDoc, doc, updateDoc, arrayUnion, getDoc, addDoc, query, where, limit, onSnapshot, orderBy, arrayRemove } from 'firebase/firestore';
import { translateText } from './translateText';
import { width } from 'react-native-size-scaling';
import * as FileSystem from 'expo-file-system';

const ChatScreen = ({ route, navigation }) => {
    const { user } = useUser();
    const { userEmail, userName, userImage, userLang } = route.params;
    const [messages, setMessages] = useState([]);
    const [isAttachImage, setIsAttachImage] = useState(false);
    const [imagePath, setImagePath] = useState('');
    const [text, setText] = useState('');
    const [recording, setRecording] = useState(null);
    const [isRecording, setIsRecording] = useState(false);
    const bars = useRef([...Array(20)].map(() => new Animated.Value(20))).current;
    const [currentlyPlayingAudio, setCurrentlyPlayingAudio] = useState(null);
    const [isAudioPlaying, setIsAudioPlaying] = useState(false);
    const [audioUri, setAudioUri] = useState('');
    const [currentUser, setcurrentUser] = useState(user?.email);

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
                    readBy: [currentUserEmail]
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
            const chatDocRef = doc(db, 'chats', chatId);
            const chatDocSnapshot = await getDoc(chatDocRef);

            if (chatDocSnapshot.exists() && chatDocSnapshot.data()?.deleted === true) {
                Alert.alert('Chat Deleted', 'This chat has been deleted.');
                navigation.goBack();
                return;
            }

            // Mark chat as read when opening
            await updateDoc(chatDocRef, {
                readBy: arrayUnion(user.email)
            });

            const messagesRef = collection(db, 'chats', chatId, 'messages');
            const q = query(
                messagesRef,
                orderBy('createdAt', 'desc')
            );

            // Set up real-time listener
            const unsubscribe = onSnapshot(q, async (querySnapshot) => {
                const fetchedMessages = querySnapshot.docs.map((doc) => ({
                    _id: doc.id,
                    text: doc.data().text,
                    createdAt: doc.data().createdAt?.toDate() || new Date(),
                    user: doc.data().user,
                    image: doc.data().image || null,
                    audio: doc.data().audio || null,
                    duration: doc.data().duration || null
                }));

                if (fetchedMessages.length > messages.length) {
                    await updateDoc(doc(db, 'chats', chatId), {
                        readBy: arrayUnion(user.email)
                    });
                }

                setMessages(fetchedMessages);
            });

            return unsubscribe; // Return the unsubscribe function

        } catch (error) {
            console.error('Error fetching messages:', error);
        }
    };

    const uploadImageToCloudinary = async (imageUri) => {
        try {
            const data = new FormData();
            data.append('file', {
                uri: imageUri,
                type: 'image/jpeg',
                name: 'profile.jpg',
            });
            data.append('upload_preset', 'ml_default');

            const response = await fetch('https://api.cloudinary.com/v1_1/durt06inx/image/upload', {
                method: 'POST',
                body: data,
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'multipart/form-data',
                },
            });

            const result = await response.json();
            console.log('Cloudinary response:', result);

            if (!response.ok || !result.secure_url) {
                throw new Error(result.error?.message || 'Image upload failed');
            }

            return result.secure_url;
        } catch (error) {
            console.error('Upload Error:', error.message);
            throw error;
        }
    };

    const uploadAudioToCloudinary = async (audioUri) => {
        try {
            const formData = new FormData();
            formData.append('file', {
                uri: audioUri,
                name: 'audio.m4a', // or audio.mp4
                type: 'audio/m4a', // match your recorded file type
            });

            formData.append('upload_preset', 'audio_upload'); // ✅ your new preset

            const response = await fetch(
                'https://api.cloudinary.com/v1_1/durt06inx/video/upload', // ✅ key fix
                {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'Content-Type': 'multipart/form-data',
                    },
                }
            );

            const result = await response.json();
            if (!response.ok || !result.secure_url) {
                throw new Error(result?.error?.message || 'Upload failed');
            }

            return result.secure_url;
        } catch (error) {
            console.error('Upload error:', error);
            throw error;
        }
    };



    const handleSendMessage = async (message) => {
        try {
            const chatId = generateChatId(user.email, userEmail);
            const messagesRef = collection(db, 'chats', chatId, 'messages');

            // Add the message to Firestore
            const docRef = await addDoc(messagesRef, message);

            // Update the chat document
            const chatDocRef = doc(db, 'chats', chatId);
            await updateDoc(chatDocRef, {
                lastMessage: message.text || '[Media]', // Handle cases where text might be empty
                lastMessageTime: message.createdAt,
                readBy: arrayRemove(userEmail) // Mark as unread for recipient
            });

            // Update local state with the new message ID from Firestore
            // setMessages(previousMessages =>
            //     GiftedChat.append(previousMessages, [{
            //         ...message,
            //         _id: docRef.id // Use the Firestore document ID
            //     }])
            // );

        } catch (error) {
            console.error('Error sending message to Firestore:', error);
            Alert.alert('Error', 'Failed to send message.');
        }
    };

    useEffect(() => {
        let unsubscribeMessages = () => { };

        const loadChat = async () => {
            const chatId = await createOrGetChat(user.email, userEmail, user.fullName, userName, userImage);
            if (chatId) {
                unsubscribeMessages = await fetchMessages(chatId);
            }
        };

        if (userEmail) {
            loadChat();
        }

        // Cleanup function
        return () => {
            unsubscribeMessages(); // Unsubscribe from messages listener
            if (recording) {
                recording.stopAndUnloadAsync();
            }
            if (currentlyPlayingAudio) {
                currentlyPlayingAudio.unloadAsync();
            }
        };
    }, [user.email, userEmail]);

    useEffect(() => {
        return () => {
            if (recording) {
                recording.stopAndUnloadAsync();
            }
        };
    }, [recording]);

    useEffect(() => {
        return () => {
            if (currentlyPlayingAudio) {
                currentlyPlayingAudio.unloadAsync();
            }
        };
    }, [currentlyPlayingAudio]);

    useEffect(() => {
        if (isRecording) {
            bars.forEach((bar, index) => {
                const animate = () => {
                    Animated.loop(
                        Animated.sequence([
                            Animated.timing(bar, {
                                toValue: Math.random() * 30 + 10,
                                duration: 750,
                                useNativeDriver: false,
                            }),
                            Animated.timing(bar, {
                                toValue: Math.random() * 30 + 10,
                                duration: 750,
                                useNativeDriver: false,
                            }),
                        ])
                    ).start();
                };
                animate();
            });
        } else {
            bars.forEach(bar => bar.stopAnimation());
        }
    }, [isRecording]);

    const startRecording = async () => {
        try {
            console.log('Requesting permissions..');
            await Audio.requestPermissionsAsync();
            await Audio.setAudioModeAsync({
                allowsRecordingIOS: true,
                playsInSilentModeIOS: true,
            });

            console.log('Starting recording..');
            const { recording } = await Audio.Recording.createAsync(
                Audio.RecordingOptionsPresets.HIGH_QUALITY
            );
            setRecording(recording);
            setIsRecording(true);
            console.log('Recording started');
        } catch (err) {
            console.error('Failed to start recording', err);
        }
    };

    const stopRecordingGen = async () => {
        console.log('Stopping recording..');
        // setIsRecording(false);
        await recording.stopAndUnloadAsync();
        const uri = recording.getURI();
        console.log('Recording stopped and stored at. <stop recording function>', uri);
        // setRecording(null);
        setAudioUri(uri);
    };

    const stopRecording = async () => {
        try {
            console.log('Stopping recording...');
            await recording.stopAndUnloadAsync();
            const uri = recording.getURI();
            console.log('Audio file URI:', uri);

            // Verify file exists
            const fileInfo = await FileSystem.getInfoAsync(uri);
            if (!fileInfo.exists) {
                throw new Error('Audio file not found');
            }
            console.log('Audio file size:', fileInfo.size, 'bytes');

            return uri;
        } catch (error) {
            console.error('Error stopping recording:', error);
            throw error;
        } finally {
            setRecording(null);
        }
    };

    const playAudio = async (audioUri) => {
        try {
            if (currentlyPlayingAudio) {
                await currentlyPlayingAudio.unloadAsync();
            }

            const { sound } = await Audio.Sound.createAsync(
                { uri: audioUri },
                { shouldPlay: true }
            );

            setCurrentlyPlayingAudio(sound);
            setIsAudioPlaying(true);

            sound.setOnPlaybackStatusUpdate((status) => {
                if (status.didJustFinish) {
                    setIsAudioPlaying(false);
                }
            });

            await sound.playAsync();
        } catch (error) {
            console.error('Error playing audio:', error);
        }
    };

    const stopAudio = async () => {
        if (currentlyPlayingAudio) {
            await currentlyPlayingAudio.stopAsync();
            setIsAudioPlaying(false);
        }
    };

    const formatDuration = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    };

    const renderMessageAudio = (props) => {
        const { currentMessage } = props;
        const isCurrentUser = currentMessage.user._id === currentUser;
        // const barHeights = [4, 8, 12, 7, 15, 10, 18, 6, 13, 9, 16, 5, 11, 7, 14, 8, 12, 6, 10, 4];
        const barHeights = Array(20).fill(0).map(() => Math.random() * 30 + 10);

        return (
            <View style={[
                styles.audioContainer,
                isCurrentUser ? styles.audioContainerRight : styles.audioContainerLeft
            ]}>
                {isAudioPlaying && currentlyPlayingAudio?._loaded &&
                    currentlyPlayingAudio._uri === currentMessage.audio ? (
                    <TouchableOpacity onPress={stopAudio} style={styles.audioControl}>
                        <Ionicons name="stop" size={24} color={isCurrentUser ? '#fff' : '#007AFF'} />
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity
                        onPress={() => playAudio(currentMessage.audio)}
                        style={styles.audioControl}
                    >
                        <Ionicons name="play" size={24} color={isCurrentUser ? '#fff' : '#007AFF'} />
                    </TouchableOpacity>
                )}

                <View style={styles.audioBars}>
                    {barHeights.map((height, index) => (
                        <View
                            key={index}
                            style={[
                                styles.audioBar,
                                { height },
                                isCurrentUser ? styles.audioBarRight : styles.audioBarLeft
                            ]}
                        />
                    ))}
                </View>

                <Text style={[
                    styles.durationText,
                    isCurrentUser ? styles.durationTextRight : styles.durationTextLeft
                ]}>
                    {currentMessage.duration ? formatDuration(currentMessage.duration) : '0:00'}
                </Text>
            </View>
        );
    };

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [4, 4],
            quality: 1,
        });

        if (!result.canceled) {
            setIsAttachImage(true);
            setImagePath(result.assets[0].uri); // Store image URI
            console.log('Selected image: ', result.assets[0].uri);
            setText(' ');
        } else {
            Alert.alert('No image selected', 'You did not pick any image.');
        }
    };

    const onSend = useCallback(async (messages = []) => {
        const [messageToSend] = messages;
        console.log(currentUser);
        const user = { _id: currentUser, name: 'You', avatar: '' };

        if (isRecording) {
            console.log('Stopping recording before sending...');
            try {
                setIsRecording(false);
                // console.log("++++++++++++\nMessage: ", messageToSend, "\n+++++++++");
                // await recording.stopAndUnloadAsync();
                // const uri = recording.getURI();
                // console.log('Recording uri', uri);
                // const { sound, status } = await recording.createNewLoadedSoundAsync();
                // const durationSeconds = status.durationMillis / 1000;

                // const uploadedAudioUrl = await uploadAudioToCloudinary(uri);

                // // Create audio message
                // const audioMessage = {
                //     _id: Date.now().toString(),
                //     createdAt: new Date(),
                //     user: { _id: 1 },
                //     audio: uploadedAudioUrl,
                //     duration: durationSeconds,
                // };

                // setMessages(prev => GiftedChat.append(prev, audioMessage));
                handleSendMessage(messageToSend);
                setRecording(null);
                return; // Exit after handling audio
            } catch (err) {
                console.error('Failed to stop recording', err);
            }
        }
        if (isAttachImage) {
            const uploadedImageUrl = await uploadImageToCloudinary(imagePath);
            console.log("console here >>> ABOVE");
            // if (message !== " ") {
            // const translated = await translateText(message, userLang);
            // }
            console.log("Message was: ", messageToSend.text, "\nand user lang: ", userLang);
            const message = messageToSend.text;
            const translated = await translateText(message, userLang);
            console.log("TRANSLATED :  ", translated)
            console.log("console here >>> BELOW")

            const newMessage = {
                createdAt: new Date(), // Let Firestore generate the ID
                text: translated || message,
                user: user,
                image: uploadedImageUrl,
            };
            console.log("NEW MESSAGE SET");

            await handleSendMessage(newMessage);
            console.log('MESSAGE SENT AND BACK');
            setImagePath('');
            setIsAttachImage(false);
        } else {
            const message = messageToSend.text;
            const translated = await translateText(message, userLang);

            const textMessage = {
                createdAt: new Date(), // Let Firestore generate the ID
                text: translated || message,
                user: user,
            };

            await handleSendMessage(textMessage);
        }
    }, [imagePath, isAttachImage, text, isRecording]);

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
        if (isRecording) {
            return (
                <TouchableOpacity
                    onPress={async () => {
                        try {
                            const audioUri = await stopRecording();
                            console.log('Preparing to send audio:', audioUri);

                            // Get audio duration
                            const { sound, status } = await Audio.Sound.createAsync(
                                { uri: audioUri },
                                { shouldPlay: false }
                            );
                            const durationSeconds = status.durationMillis / 1000;
                            await sound.unloadAsync();

                            // Upload to Cloudinary
                            console.log('Uploading audio to Cloudinary...');
                            const audioUrl = await uploadAudioToCloudinary(audioUri);
                            console.log('Audio uploaded:', audioUrl);

                            // Create proper message structure for GiftedChat
                            const audioMessage = [{
                                _id: Date.now().toString(),
                                createdAt: new Date(),
                                user: { _id: currentUser }, // Use currentUser instead of hardcoded 1
                                audio: audioUrl,
                                duration: durationSeconds,
                                text: '', // Required by GiftedChat
                            }];

                            // Send through GiftedChat's system
                            props.onSend(audioMessage);

                        } catch (error) {
                            console.error('Failed to send audio:', error);
                            Alert.alert('Error', 'Failed to send audio message');
                        }
                    }}
                    style={styles.sendButton}
                >
                    <IconButton icon="send" size={25} iconColor="#fff" />
                </TouchableOpacity>
            );
        }

        return (
            <Send {...props}>
                <View style={{ flexDirection: 'row' }}>
                    {(!isAttachImage && !isRecording) ? (
                        <TouchableOpacity onPress={pickImage}>
                            <MaterialIcons
                                name="add-photo-alternate"
                                size={30}
                                color="#007AFF"
                                style={{ marginHorizontal: 5 }}
                            />
                        </TouchableOpacity>
                    ) : (<></>)}
                    {(text.length > 0 || isAttachImage) ? (
                        <View style={styles.sendButton}>
                            <IconButton icon="send" size={25} iconColor="#fff" />
                        </View>
                    ) : (
                        <TouchableOpacity onPress={startRecording} style={styles.micButton}>
                            <Ionicons name="mic" size={30} color="#fff" />
                        </TouchableOpacity>
                    )}
                </View>
            </Send>
        );
    };

    const renderChatFooter = useCallback(() => {
        if (isRecording) {
            return (
                <View style={styles.chatFooter}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 10 }}>
                        {bars.map((bar, index) => (
                            <Animated.View
                                key={index}
                                style={{
                                    width: 5,
                                    height: bar,
                                    backgroundColor: '#007AFF',
                                    marginHorizontal: 3,
                                    borderRadius: 2,
                                }}
                            />
                        ))}
                    </View>
                    <TouchableOpacity
                        onPress={() => {
                            stopRecording(); // if you have cleanup here
                            setIsRecording(false);
                        }}
                        style={styles.buttonFooterChatStop}
                    >
                        <Text style={styles.textFooterChat}>Cancel</Text>
                    </TouchableOpacity>
                </View>
            );
        }


        if (imagePath) {
            return (
                <View style={styles.chatFooter}>
                    <Image source={{ uri: imagePath }} style={{ height: 75, width: 75 }} />
                    <TouchableOpacity
                        onPress={() => {
                            setImagePath('');
                            setIsAttachImage(false);
                            setText('');
                        }}
                        style={styles.buttonFooterChatImg}
                    >
                        <Text style={styles.textFooterChat}>X</Text>
                    </TouchableOpacity>
                </View>
            );
        }
        return null;
    }, [imagePath, isRecording]);

    const renderBubble = (props) => {
        const { currentMessage } = props;
        // console.log('currentMessage.user._id:', currentMessage.user._id, 'currentUser:', currentUser);
        // const isCurrentUser = currentMessage.user._id === currentUser;
        // console.log(isCurrentUser);
        // const position = currentMessage.user._id === currentUser ? 'left' : 'right';
        return (
            <View>
                <Bubble
                    {...props}
                    renderMessageImage={() => (
                        // Just render the image without any onPress or preview
                        currentMessage.image ? (
                            <Image
                                source={{ uri: currentMessage.image }}
                                style={{ width: 150, height: 150, borderRadius: 10, margin: 3 }}
                                resizeMode="cover"
                            />
                        ) : null
                    )}
                    renderMessageAudio={() => (
                        currentMessage.audio ? renderMessageAudio(props) : null
                    )}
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
                    // user={{ _id: 1 }}
                    user={{ _id: currentUser }}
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
                            textInputProps={{
                                placeholderTextColor: '#ccc',
                                multiline: true,
                                style: {
                                    height: 'auto',
                                    width: '70%',
                                    maxHeight: 100,
                                    backgroundColor: '#fff',
                                    borderRadius: 20,
                                    padding: 10,
                                    margin: 10,
                                    marginBottom: 5,
                                },
                            }}
                        />
                    )}
                    renderBubble={renderBubble}
                    renderChatFooter={renderChatFooter}
                // renderAvatar={() => null}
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
    micButton: {
        backgroundColor: '#007AFF',
        borderRadius: 20,
        height: 35,
        width: 35,
        marginLeft: 3,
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
        marginBottom: Platform.OS === 'ios' ? 60 : 30, // Adjust based on your header height and position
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
    chatFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 10,
        backgroundColor: 'white',
        borderRadius: 10,
        marginHorizontal: 10,
        marginBottom: 10,
    },
    buttonFooterChatImg: {
        backgroundColor: 'red',
        borderRadius: 5,
        width: 25,
        height: 25,
        textAlign: 'center',
        alignItems: 'center',
        justifyContent: 'center',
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
    audioContainerRight: {
        backgroundColor: '#007AFF',
        borderRadius: 15,
        borderBottomRightRadius: 0,
    },
    audioContainerLeft: {
        backgroundColor: '#E5E5EA',
        borderRadius: 15,
        borderBottomLeftRadius: 0,
    },
    audioControl: {
        padding: 8,
    },
    audioContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        minWidth: 250, // Ensure enough space for visualization
    },
    audioBars: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 40, // Increased container height
        marginHorizontal: 8,
        flex: 1,
    },
    audioBar: {
        width: 4, // Slightly wider bars
        marginHorizontal: 1.5, // Reduced spacing between bars
        borderRadius: 2, // Rounded corners
        backgroundColor: '#888',
    },
    audioBarRight: {
        backgroundColor: 'rgba(255,255,255,0.7)',
    },
    audioBarLeft: {
        backgroundColor: 'rgba(0,0,0,0.3)',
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

