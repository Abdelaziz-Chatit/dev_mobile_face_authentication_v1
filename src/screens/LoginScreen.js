
import React, { useState } from 'react';

import {
  View,
  Text,
  TextInput,
  Pressable,
  Alert,
  StyleSheet,
  ScrollView
} from 'react-native';

export default function LoginScreen({ navigation }) {

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = () => {

    if (email.trim() === '' || password.trim() === '') {
      Alert.alert(
        'Champs obligatoires',
        'Veuillez remplir tous les champs.'
      );
      return;
    }

    navigation.replace('Dashboard');
  };

  return (
    <View style={styles.container}>

      <ScrollView contentContainerStyle={styles.content}>

        <View style={styles.header}>

          <View style={styles.logo}>
            <Text style={styles.logoText}>GE</Text>
          </View>

          <Text style={styles.title}>
            Gestion des employés
          </Text>

          <Text style={styles.subtitle}>
            Espace d'administration
          </Text>

        </View>

        <View style={styles.card}>

          <Text style={styles.welcome}>
            Bienvenue
          </Text>

          <Text style={styles.description}>
            Connectez-vous à votre espace administrateur.
          </Text>

          <Text style={styles.label}>
            Adresse e-mail
          </Text>

          <TextInput
            style={styles.input}
            placeholder="exemple@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />

          <Text style={styles.label}>
            Mot de passe
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Votre mot de passe"
            secureTextEntry={true}
            value={password}
            onChangeText={setPassword}
          />

          <Pressable
            style={styles.button}
            onPress={handleLogin}
          >
            <Text style={styles.buttonText}>
              Se connecter
            </Text>
          </Pressable>

        </View>

      </ScrollView>

    </View>
  );
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: '#F3F6FC',
  },

  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },

  header: {
    alignItems: 'center',
    marginBottom: 30,
  },

  logo: {
    width: 65,
    height: 65,
    borderRadius: 18,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
  },

  logoText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
  },

  title: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#172554',
  },

  subtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 8,
  },

  card: {
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 18,
    elevation: 3,
  },

  welcome: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#172554',
    marginBottom: 8,
  },

  description: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 28,
  },

  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 8,
  },

  input: {
    height: 50,
    borderWidth: 1,
    borderColor: '#DCE3EE',
    borderRadius: 10,
    paddingHorizontal: 14,
    marginBottom: 20,
    backgroundColor: '#FFFFFF',
  },

  button: {
    backgroundColor: '#2563EB',
    height: 52,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

});
