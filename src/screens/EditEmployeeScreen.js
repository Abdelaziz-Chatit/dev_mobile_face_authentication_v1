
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

export default function EditEmployeeScreen({ route, navigation }) {

  const employeeId = route.params?.employeeId;

  const employe = useEmployeeStore((state) =>
    state.employes.find((item) => item.id === employeeId)
  );

  const employes = useEmployeeStore((state) => state.employes);

  const modifierEmploye = useEmployeeStore(
    (state) => state.modifierEmploye
  );

  const [prenom, setPrenom] = useState(employe?.prenom || '');
  const [nom, setNom] = useState(employe?.nom || '');
  const [matricule, setMatricule] = useState(employe?.matricule || '');
  const [poste, setPoste] = useState(employe?.poste || '');
  const [departement, setDepartement] = useState(employe?.departement || '');

  if (!employe) {
    return (
      <View style={styles.container}>
        <Text style={styles.titre}>Employé introuvable.</Text>
      </View>
    );
  }

  const handleModifier = () => {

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
      (item) =>
        item.id !== employe.id &&
        item.matricule.toLowerCase() === matricule.trim().toLowerCase()
    );

    if (matriculeExiste) {
      Alert.alert(
        'Matricule existant',
        'Ce matricule est déjà utilisé par un autre employé.'
      );

      return;
    }

    const informationsModifiees = {
      prenom: prenom.trim(),
      nom: nom.trim(),
      matricule: matricule.trim().toUpperCase(),
      poste: poste.trim(),
      departement: departement.trim()
    };

    modifierEmploye(employe.id, informationsModifiees);

    Alert.alert(
      'Succès',
      'Les informations de l’employé ont été modifiées.',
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
        Modifier un employé
      </Text>

      <Text style={styles.sousTitre}>
        Modifiez les informations de l'employé.
      </Text>

      <View style={styles.formulaire}>

        <Text style={styles.label}>Prénom</Text>

        <TextInput
          style={styles.input}
          value={prenom}
          onChangeText={setPrenom}
        />

        <Text style={styles.label}>Nom</Text>

        <TextInput
          style={styles.input}
          value={nom}
          onChangeText={setNom}
        />

        <Text style={styles.label}>Matricule</Text>

        <TextInput
          style={styles.input}
          value={matricule}
          onChangeText={setMatricule}
          autoCapitalize="characters"
        />

        <Text style={styles.label}>Poste</Text>

        <TextInput
          style={styles.input}
          value={poste}
          onChangeText={setPoste}
        />

        <Text style={styles.label}>Département</Text>

        <TextInput
          style={styles.input}
          value={departement}
          onChangeText={setDepartement}
        />

        <Pressable
          style={styles.button}
          onPress={handleModifier}
        >
          <Text style={styles.buttonText}>
            Enregistrer les modifications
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
    fontSize: 15,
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
