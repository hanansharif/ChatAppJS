import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth, db } from '../firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

export const getUserFromFirestore = async (email) => {
    try {
        const docRef = doc(db, 'users', email);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            // return docSnap.data();
            return { ...docSnap.data(), email: docSnap.id };
        } else {
            console.warn('No such user document in Firestore');
            return null;
        }
    } catch (error) {
        console.error('Error fetching user from Firestore:', error);
        return null;
    }
};

// Save user info
export const saveUserToStorage = async (user) => {
    try {
        await AsyncStorage.setItem('user', JSON.stringify(user));
    } catch (e) {
        console.error('Error saving user to storage', e);
    }
};

// Load user info
export const loadUserFromStorage = async () => {
    try {
        const user = await AsyncStorage.getItem('user');
        return user ? JSON.parse(user) : null;
    } catch (e) {
        console.error('Error loading user from storage', e);
        return null;
    }
};

// Remove user info
export const clearUserFromStorage = async () => {
    try {
        await AsyncStorage.removeItem('user');
    } catch (e) {
        console.error('Error clearing user from storage', e);
    }
};

// Auth logic
export const signUp = async (email, password, fullName, bio, profileImageUrl) => {
    const result = await createUserWithEmailAndPassword(auth, email, password);

    const customUser = {
        // uid: result.user.uid,
        fullName,
        email,
        bio,
        profileImage: profileImageUrl,
        language: 'ur'
    };

    await saveUserToStorage(customUser);
    return customUser;
};

export const signIn = async (email, password) => {
    try {
        const lowerCaseEmail = email.toLowerCase();
        const result = await signInWithEmailAndPassword(auth, email, password);
        const userDoc = await getUserFromFirestore(result.user.email); // ← Add this function
        // await saveUserToStorage(userDoc);
        // return userDoc;
        if (userDoc) {
            // We don't need to explicitly add uid here if email is the identifier
            await saveUserToStorage(userDoc);
            return userDoc;
        } else {
            throw new Error("User data not found in Firestore.");
        }
        // await saveUserToStorage(result.user);
        // return result.user;
    } catch (error) {
        console.error('signIn error:', error);
        throw error;
    }
};


export const logout = async (setUserCallback) => {
    try {
        await signOut(auth);
        await clearUserFromStorage();
        if (setUserCallback) setUserCallback(null);
    } catch (e) {
        console.error('Logout failed', e);
    }
};
