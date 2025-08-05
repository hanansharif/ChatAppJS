// import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialIcons';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { loadUserFromStorage } from './screens/authService'; // from Step 3 earlier
import { UserProvider } from './UserContext';
import LoginScreen from './screens/LoginScreen';
import SignUpScreen from './screens/SignUpScreen';
import ForgotPasswordScreen from './screens/ForgotPasswordScreen';
import OTPScreen from './screens/OTPScreen';
import ChatScreen from './screens/ChatScreen';
import ProfileScreen from './screens/ProfileScreen';
import SettingsScreen from './screens/SettingsScreen';
import ChatListScreen from './screens/ChatListScreen';
import UsersListScreen from './screens/UsersListScreen';
import FriendsScreen from './screens/FriendsScreen';
import FriendReqScreen from './screens/FriendReqScreen';
import ForwardScreen from './screens/ForwardScreen';
import ChatBotScreen from './screens/ChatBotScreen';
import Bin from './screens/Bin';
import Blocked from './screens/Blocked';
import ChangePswd from './screens/ChangePswd';
import { TouchableOpacity, View, Text, StyleSheet, Image, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Bottom Tabs for ChatList & UsersList
const ChatTabs = () => (
  // <UserProvider>
  <Tab.Navigator screenOptions={{ headerShown: false, tabBarStyle: { backgroundColor: '#fff' } }}>
    <Tab.Screen
      name="ChatsList"
      component={ChatListScreen}
      options={{
        tabBarIcon: ({ color, size }) => <Icon name="chat" color={color} size={size} />,
        tabBarLabel: 'Chats'
      }}
    />
    <Tab.Screen
      name="Friends"
      component={FriendsScreen}
      options={{
        tabBarIcon: ({ color, size }) => <Icon name="contacts" color={color} size={size} />,
        tabBarLabel: 'Friends'
      }}
    />
    <Tab.Screen
      name="FriendReq"
      component={FriendReqScreen}
      options={{
        tabBarIcon: ({ color, size }) => <Icon name="person-add-alt-1" color={color} size={size} />,
        tabBarLabel: 'Friend Requests'
      }}
    />
    <Tab.Screen
      name="UsersList"
      component={UsersListScreen}
      options={{
        tabBarIcon: ({ color, size }) => <Icon name="people-alt" color={color} size={size} />,
        tabBarLabel: 'All Users'
      }}
    />
  </Tab.Navigator>
  // </UserProvider>
);

const App = () => {
  const [user, setUser] = useState(null);
  // const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkUser = async () => {
      const storedUser = await loadUserFromStorage();
      if (storedUser) {
        setUser(storedUser);
        // setLoading(false);
      }
    };
    checkUser();
  }, []);

  // if (loading) {
  //   return <ActivityIndicator size="large" style={{ flex: 1 }} />;
  // }

  return (
    <UserProvider>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName={user ? 'ChatTabs' : 'Login'}>
          {!user ? (
            <>
              {/* Authentication Screens */}
              <Stack.Screen name="Login">
                {(props) => <LoginScreen {...props} setUser={setUser} />}
              </Stack.Screen>
              <Stack.Screen name="SignUp" >
                {(props) => <SignUpScreen {...props} setUser={setUser} />}
              </Stack.Screen>
              <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{
                headerShown: true,
                title: '',
                headerBackTitle: 'Back',
                headerStyle: {
                  backgroundColor: '#f4f4f4',
                },
                headerShadowVisible: false,
              }}
              />
              <Stack.Screen name="OTPScreen" component={OTPScreen} options={{
                headerShown: true,
                title: '',
                headerBackTitle: 'Back',
                headerStyle: {
                  backgroundColor: '#f4f4f4',
                },
                headerShadowVisible: false,
              }}
              />
            </>
          ) : (
            <>
              <Stack.Screen name="ChatTabs" component={ChatTabs} options={{ headerShown: false }} />
              <Stack.Screen name="Bin" component={Bin} options={({ route, navigation }) => ({
                headerShown: true,
                title: 'Deleted Chats',
                headerBackTitle: 'Back',
                headerTitleAlign: 'center',
                headerRight: () => (
                  <TouchableOpacity onPress={() => route.params?.toggleDropdown()}>
                    <Ionicons name="ellipsis-vertical" size={24} color="#000" />
                  </TouchableOpacity>
                ),
              })} />
              <Stack.Screen name="Blocked" component={Blocked} options={({ route, navigation }) => ({
                headerShown: true,
                title: 'Blocked Users',
                headerBackTitle: 'Back',
                headerTitleAlign: 'center',
              })} />
              <Stack.Screen name="Forward" component={ForwardScreen} />
              <Stack.Screen name="ChangePswd" component={ChangePswd} options={({ route, navigation }) => ({
                headerShown: true,
                title: 'Change Password',
                headerBackTitle: 'Back',
                headerTitleAlign: 'center',
              })} />
              <Stack.Screen
                name="ChatScreen"
                component={ChatScreen}
                options={({ route, navigation }) => ({
                  headerShown: true,
                  headerTitle: () => (
                    <View style={styles.headerTitleContainer}>
                      {route.params?.userImage && (
                        <Image source={{ uri: route.params.userImage }} style={styles.headerImage} />
                      )}
                      <Text style={styles.headerTitleText}>{route.params?.userName || 'Chat'}</Text>
                    </View>
                  ),
                  headerLeft: () => (
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerLeft}>
                      <Ionicons
                        name='arrow-back'  // Use 'arrow-back' for Android
                        size={Platform.OS === 'ios' ? 30 : 24}
                        color="black"
                      />
                    </TouchableOpacity>
                  ),
                  headerStyle: styles.headerStyle,
                })}
              />
              <Stack.Screen
                name="ChatBotScreen"
                component={ChatBotScreen}
                options={({ route, navigation }) => ({
                  headerShown: true,
                  headerTitle: () => (
                    <View style={styles.headerTitleContainer}>
                      {route.params?.userImage && (
                        <Image source={{ uri: route.params.userImage }} style={styles.headerImage} />
                      )}
                      <Text style={styles.headerTitleText}>{route.params?.userName || 'Chat'}</Text>
                    </View>
                  ),
                  headerLeft: () => (
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerLeft}>
                      <Ionicons
                        name='arrow-back'  // Use 'arrow-back' for Android
                        size={Platform.OS === 'ios' ? 30 : 24}
                        color="black"
                      />
                    </TouchableOpacity>
                  ),
                  headerStyle: styles.headerStyle,
                })}
              />
              <Stack.Screen
                name="ProfileScreen"
                component={ProfileScreen}
                options={({ route, navigation }) => ({
                  headerShown: true,
                  title: 'Profile',
                  headerBackTitle: 'Back',
                  headerTitleAlign: 'center',
                })}
              />
              <Stack.Screen
                name="SettingsScreen"
                // component={SettingsScreen}
                options={({ route, navigation }) => ({
                  headerShown: true,
                  title: 'Settings',
                  headerBackTitle: 'Back',
                  headerTitleAlign: 'center',
                })}
              >
                {(props) => <SettingsScreen {...props} setUser={setUser} />}
              </Stack.Screen>
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </UserProvider>
  );
};

const styles = StyleSheet.create({
  headerStyle: {
    backgroundColor: '#f2f2f2', // Light background color for the header
    elevation: 0, // Remove shadow on Android
    shadowOpacity: 0, // Remove shadow on iOS
  },
  headerLeft: {
    marginRight: 16,
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerImage: {
    width: 30,
    height: 30,
    borderRadius: 15,
    marginRight: 10,
  },
  headerTitleText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'black',
  },
  headerRight: {
    marginRight: 16,
  },
  menuOptions: {
    backgroundColor: 'white',
    borderRadius: 5,
    marginTop: 30, // Adjust as needed
    marginRight: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3,
  },
  menuOptionText: {
    padding: 10,
    fontSize: 16,
    color: 'black',
  },
});

export default App;
