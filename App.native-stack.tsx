import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {enableScreens} from 'react-native-screens';

enableScreens();

const Stack = createNativeStackNavigator();

function Home() {
  return (
    <View style={styles.home}>
      <Text style={styles.copy}>
        Yellow should show through the native header.
      </Text>
    </View>
  );
}

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerTransparent: true,
          headerShadowVisible: false,
          headerStyle: {backgroundColor: 'transparent'},
          headerTitle: 'Transparent header',
        }}>
        <Stack.Screen name="Home" component={Home} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  home: {
    flex: 1,
    backgroundColor: '#FFE082',
    padding: 16,
    justifyContent: 'center',
  },
  copy: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
  },
});
