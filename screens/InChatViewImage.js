// src/components/InChatViewImage.js
import React from 'react';
import {
    View,
    Modal,
    TouchableOpacity,
    StyleSheet,
    Text,
    Image,
} from 'react-native';

const InChatViewImage = ({ visible, imageUri, onClose }) => {
    return (
        <Modal
            visible={visible}
            transparent={false}
            onRequestClose={onClose}
            animationType="slide"
        >
            <View style={styles.container}>
                <Image source={{ uri: imageUri }} style={styles.image} resizeMode="contain" />
                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                    <Text style={styles.closeText}>X</Text>
                </TouchableOpacity>
            </View>
        </Modal>
    );
};

export default InChatViewImage;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
        justifyContent: 'center',
        alignItems: 'center',
    },
    image: {
        width: '100%',
        height: '100%',
    },
    closeButton: {
        position: 'absolute',
        top: 50,
        left: 20,
        backgroundColor: 'rgba(255,255,255,0.6)',
        borderRadius: 25,
        padding: 10,
    },
    closeText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#000',
    },
});
