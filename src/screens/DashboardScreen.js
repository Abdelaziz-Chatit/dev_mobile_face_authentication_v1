import React from 'react';

import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView
} from 'react-native';

export default function DashboardScreen({ navigation }) {

  return (
    <ScrollView contentContainerStyle={styles.container}>

      <Text style={styles.title}>
        Tableau de bord
      </Text>

      <Text style={styles.subtitle}>
        Bienvenue dans votre espace d'administration.
      </Text>

      <View style={styles.card}>
        <Text style={styles.label}>Total des employés</Text>
        <Text style={styles.number}>128</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Employés actifs</Text>
        <Text style={styles.number}>116</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Cartes NFC actives</Text>
        <Text style={styles.number}>105</Text>
      </View>

      <Pressable
         style={styles.employeesButton}
         onPress={() => navigation.navigate('Employees')}
      >
       <Text style={styles.employeesButtonText}>
          Consulter les employés
       </Text>
      </Pressable>

      <Pressable
         style={styles.faceButton}
         onPress={() => navigation.navigate('FaceAuthentication')}
      >
       <Text style={styles.faceButtonText}>
         Authentification faciale
       </Text>
      </Pressable>

      <Text style={styles.note}>
        Données de démonstration
      </Text>

      <Pressable
        style={styles.button}
        onPress={() => navigation.replace('Login')}
      >
        <Text style={styles.buttonText}>
          Déconnexion
        </Text>
      </Pressable>

    </ScrollView>
  );
}

const styles = StyleSheet.create({

  container: {
    flexGrow: 1,
    padding: 24,
    backgroundColor: '#F3F6FC',
    justifyContent: 'center',
  },

  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#172554',
    marginBottom: 10,
  },

  subtitle: {
    fontSize: 15,
    color: '#64748B',
    marginBottom: 30,
  },

  card: {
    backgroundColor: '#FFFFFF',
    padding: 22,
    borderRadius: 14,
    marginBottom: 15,
    elevation: 2,
  },

  label: {
    fontSize: 15,
    color: '#64748B',
  },

  number: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#2563EB',
    marginTop: 8,
  },

  note: {
    color: '#94A3B8',
    textAlign: 'center',
    marginVertical: 15,
  },

  button: {
    backgroundColor: '#DC2626',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
  },

  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },

  employeesButton: {
  backgroundColor: '#2563EB',
  padding: 16,
  borderRadius: 10,
  alignItems: 'center',
  marginTop: 10,
},

employeesButtonText: {
  color: '#FFFFFF',
  fontSize: 16,
  fontWeight: 'bold',
},

faceButton: {
  backgroundColor: '#0F766E',
  padding: 16,
  borderRadius: 10,
  alignItems: 'center',
  marginTop: 10,
},

faceButtonText: {
  color: '#FFFFFF',
  fontSize: 16,
  fontWeight: 'bold',
},

});