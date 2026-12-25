
import React, { useState } from 'react';

import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  Alert
} from 'react-native';

import { useEmployeeStore } from '../store/employeeStore';

export default function AddEmployeeScreen({ navigation }) {

  const ajouterEmploye = useEmployeeStore(
    (state) => state.ajouterEmploye
  );

  const employes = useEmployeeStore(
    (state) => state.employes
  );

  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [matricule, setMatricule] = useState('');
  const [poste, setPoste] = useState('');
  const [departement, setDepartement] = useState('');

  const handleAjouter = () => {

    if (
      prenom.trim() === '' ||
      nom.trim() === '' ||
      matricule.trim() === '' ||
      poste.trim() === '' ||
      departement.trim() === ''
    ) {
      Alert.alert(
        'Champs obligatoires',
        'Veuillez remplir tous les champs.'
      );

      return;
    }

    const matriculeExiste = employes.some(
      (employe) =>
        employe.matricule.toLowerCase() ===
        matricule.trim().toLowerCase()
    );

    if (matriculeExiste) {

      Alert.alert(
        'Matricule existant',
        'Ce matricule est déjà utilisé.'
      );

      return;
    }

    const nouvelEmploye = {
      id: Date.now().toString(),
      prenom: prenom.trim(),
      nom: nom.trim(),
      matricule: matricule.trim().toUpperCase(),
      poste: poste.trim(),
      departement: departement.trim(),
      statut: 'Actif'
    };

    ajouterEmploye(nouvelEmploye);

    Alert.alert(
      'Succès',
      'Employé ajouté avec succès.',
      [
        {
          text: 'OK',
          onPress: () => navigation.goBack()
        }
      ]
    );

  };

  return (

    <ScrollView contentContainerStyle={styles.container}>

      <Text style={styles.titre}>
        Ajouter un employé
      </Text>

      <Text style={styles.sousTitre}>
        Remplissez les informations du nouvel employé.
      </Text>

      <View style={styles.formulaire}>

        <Text style={styles.label}>Prénom</Text>

        <TextInput
          style={styles.input}
          placeholder="Prénom de l'employé"
          value={prenom}
          onChangeText={setPrenom}
        />

        <Text style={styles.label}>Nom</Text>

        <TextInput
          style={styles.input}
          placeholder="Nom de l'employé"
          value={nom}
          onChangeText={setNom}
        />

        <Text style={styles.label}>Matricule</Text>

        <TextInput
          style={styles.input}
          placeholder="Exemple : EMP007"
          value={matricule}
          onChangeText={setMatricule}
          autoCapitalize="characters"
        />

        <Text style={styles.label}>Poste</Text>

        <TextInput
          style={styles.input}
          placeholder="Poste occupé"
          value={poste}
          onChangeText={setPoste}
        />

        <Text style={styles.label}>Département</Text>

        <TextInput
          style={styles.input}
          placeholder="Département"
          value={departement}
          onChangeText={setDepartement}
        />

        <Pressable
          style={styles.button}
          onPress={handleAjouter}
        >
          <Text style={styles.buttonText}>
            Ajouter l'employé
          </Text>
        </Pressable>

        <Pressable
          style={styles.cancelButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.cancelText}>
            Annuler
          </Text>
        </Pressable>

      </View>

    </ScrollView>

  );

}

const styles = StyleSheet.create({

  container: {
    flexGrow: 1,
    padding: 20,
    paddingTop: 55,
    backgroundColor: '#F3F6FC',
  },

  titre: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#172554',
  },

  sousTitre: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 8,
    marginBottom: 25,
  },

  formulaire: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 15,
    elevation: 2,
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
    marginTop: 5,
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

  cancelButton: {
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },

  cancelText: {
    color: '#64748B',
    fontSize: 15,
    fontWeight: '600',
  },

});
