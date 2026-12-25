import React from 'react';

import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import EmployeesScreen from '../screens/EmployeesScreen';
import AddEmployeeScreen from '../screens/AddEmployeeScreen';
import EmployeeDetailsScreen from '../screens/EmployeeDetailsScreen';
import EditEmployeeScreen from '../screens/EditEmployeeScreen';
import FaceAuthenticationScreen from '../screens/FaceAuthenticationScreen';


import LoginScreen from '../screens/LoginScreen';
import DashboardScreen from '../screens/DashboardScreen';

const Stack = createStackNavigator();

export default function AppNavigator() {

  return (
    <NavigationContainer>

      <Stack.Navigator
        initialRouteName="Login"
        screenOptions={{
          headerShown: false
        }}
      >

        <Stack.Screen
          name="Login"
          component={LoginScreen}
        />

        <Stack.Screen
          name="Dashboard"
          component={DashboardScreen}
        />

        <Stack.Screen
          name="Employees"
          component={EmployeesScreen}
        />

        <Stack.Screen
          name="AddEmployee"
          component={AddEmployeeScreen}
        />

        <Stack.Screen
          name="EmployeeDetails"
          component={EmployeeDetailsScreen}
        />

        <Stack.Screen
          name="EditEmployee"
          component={EditEmployeeScreen}
        />

        <Stack.Screen
         name="FaceAuthentication"
         component={FaceAuthenticationScreen}
        />


      </Stack.Navigator>

    </NavigationContainer>
  );
}