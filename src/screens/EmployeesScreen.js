
import React, { useState } from 'react';

import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  Pressable
} from 'react-native';

import CarteEmploye from '../components/CarteEmploye';
import { useEmployeeStore } from '../store/employeeStore';

export default function EmployeesScreen({ navigation }) {

  const [recherche, setRecherche] = useState('');
  const employes = useEmployeeStore((state) => state.employes);


  const employesFiltres = employes.filter((employe) => {

    const texte =
      (employe.prenom + ' ' +
       employe.nom + ' ' +
       employe.matricule).toLowerCase();

    return texte.includes(recherche.trim().toLowerCase());

  });

  return (

    <View style={styles.container}>

      <Text style={styles.titre}>
        Gestion des employés
      </Text>

      <Text style={styles.sousTitre}>
        Consultez et recherchez vos employés.
      </Text>

      <TextInput
        style={styles.recherche}
        placeholder="Rechercher un employé..."
        value={recherche}
        onChangeText={setRecherche}
      />


        <Pressable
            style={styles.addButton}
            onPress={() => navigation.navigate('AddEmployee')}
        >
          <Text style={styles.addButtonText}>
             + Ajouter un employé
          </Text>
        </Pressable>



      <Text style={styles.compteur}>
        {employesFiltres.length} employé(s) trouvé(s)
      </Text>

      <FlatList

        data={employesFiltres}

        keyExtractor={(item) => item.id}

        renderItem={({ item }) => (
          <CarteEmploye
            employe={item}
            onPress={() =>
              navigation.navigate('EmployeeDetails', {
                employeeId: item.id
             })
           }
         />
      )}

        ListEmptyComponent={
          <Text style={styles.vide}>
            Aucun employé trouvé.
          </Text>
        }

        showsVerticalScrollIndicator={false}

        contentContainerStyle={styles.liste}

      />

    </View>

  );

}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: '#F3F6FC',
    padding: 20,
    paddingTop: 55,
  },

  titre: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#172554',
  },

  sousTitre: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 8,
    marginBottom: 22,
  },

  recherche: {
    height: 50,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE3EE',
    borderRadius: 10,
    paddingHorizontal: 15,
    marginBottom: 18,
  },

  compteur: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#334155',
    marginBottom: 14,
  },

  liste: {
    paddingBottom: 20,
  },

  vide: {
    textAlign: 'center',
    color: '#64748B',
    marginTop: 30,
  },

  addButton: {
  backgroundColor: '#2563EB',
  padding: 15,
  borderRadius: 10,
  alignItems: 'center',
  marginBottom: 18,
  },

  addButtonText: {
  color: '#FFFFFF',
  fontSize: 15,
  fontWeight: 'bold',
 },

});
