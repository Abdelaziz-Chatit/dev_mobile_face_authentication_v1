
import React from 'react';

import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  Alert
} from 'react-native';

import { useEmployeeStore } from '../store/employeeStore';

export default function EmployeeDetailsScreen({ route, navigation }) {

  // Récupérer l'identifiant transmis par la navigation
  const employeeId = route.params?.employeeId;

  // Rechercher l'employé dans le Store Zustand
  const employe = useEmployeeStore((state) =>
    state.employes.find((item) => item.id === employeeId)
  );
  const changerStatutEmploye = useEmployeeStore(
  (state) => state.changerStatutEmploye
);

  // Vérifier si l'employé existe
  if (!employe) {
    return (
      <View style={styles.container}>
        <Text style={styles.titre}>
          Employé introuvable.
        </Text>

        <Pressable
          style={styles.button}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.buttonText}>Retour</Text>
        </Pressable>
      </View>
    );
  }

  const estActif = employe.statut === 'Actif';
  const handleChangerStatut = () => {

  const nouveauStatut = estActif ? 'Inactif' : 'Actif';

  Alert.alert(
    estActif ? 'Désactiver cet employé' : 'Réactiver cet employé',

    estActif
      ? 'Voulez-vous vraiment désactiver cet employé ?'
      : 'Voulez-vous vraiment réactiver cet employé ?',

    [
      {
        text: 'Annuler',
        style: 'cancel'
      },

      {
        text: estActif ? 'Désactiver' : 'Réactiver',

        onPress: () => {
          changerStatutEmploye(employe.id, nouveauStatut);
        }
      }
    ]
  );

};

  return (

    <ScrollView contentContainerStyle={styles.container}>

      <Text style={styles.titre}>
        Fiche employé
      </Text>

      <Text style={styles.sousTitre}>
        Informations détaillées de l'employé.
      </Text>

      <View style={styles.profileCard}>

        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {employe.prenom[0]}{employe.nom[0]}
          </Text>
        </View>

        <Text style={styles.nom}>
          {employe.prenom} {employe.nom}
        </Text>

        <Text style={styles.matricule}>
          {employe.matricule}
        </Text>

        <View style={[
          styles.badge,
          estActif ? styles.actif : styles.inactif
        ]}>
          <Text style={[
            styles.badgeText,
            estActif ? styles.texteActif : styles.texteInactif
          ]}>
            {employe.statut}
          </Text>
        </View>

      </View>

      <View style={styles.infoCard}>

        <Text style={styles.sectionTitle}>
          Informations professionnelles
        </Text>

        <View style={styles.infoItem}>
          <Text style={styles.label}>Prénom</Text>
          <Text style={styles.valeur}>{employe.prenom}</Text>
        </View>

        <View style={styles.infoItem}>
          <Text style={styles.label}>Nom</Text>
          <Text style={styles.valeur}>{employe.nom}</Text>
        </View>

        <View style={styles.infoItem}>
          <Text style={styles.label}>Matricule</Text>
          <Text style={styles.valeur}>{employe.matricule}</Text>
        </View>

        <View style={styles.infoItem}>
          <Text style={styles.label}>Poste</Text>
          <Text style={styles.valeur}>{employe.poste}</Text>
        </View>

        <View style={styles.infoItem}>
          <Text style={styles.label}>Département</Text>
          <Text style={styles.valeur}>{employe.departement}</Text>
        </View>

        <View style={styles.infoItem}>
          <Text style={styles.label}>Statut</Text>
          <Text style={styles.valeur}>{employe.statut}</Text>
        </View>

      </View>

            <Pressable
        style={[
          styles.statusButton,
          estActif ? styles.disableButton : styles.activateButton
        ]}
        onPress={handleChangerStatut}
      >
        <Text style={styles.statusButtonText}>
          {estActif
            ? 'Désactiver cet employé'
            : 'Réactiver cet employé'}
        </Text>
      </Pressable>

      <Pressable
        style={styles.editButton}
        onPress={() =>
         navigation.navigate('EditEmployee', {
          employeeId: employe.id
         })
        }
      >
      <Text style={styles.editButtonText}>
         Modifier les informations
      </Text>
     </Pressable>

      <Pressable
        style={styles.button}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.buttonText}>
          Retour à la liste
        </Text>
      </Pressable>

    </ScrollView>

  );

}

const styles = StyleSheet.create({

  container: {
    flexGrow: 1,
    backgroundColor: '#F3F6FC',
    padding: 20,
    paddingTop: 55,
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

  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 25,
    alignItems: 'center',
    marginBottom: 20,
    elevation: 2,
  },

  avatar: {
    width: 85,
    height: 85,
    borderRadius: 45,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },

  avatarText: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#2563EB',
  },

  nom: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#172554',
  },

  matricule: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 7,
    marginBottom: 14,
  },

  badge: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
  },

  actif: {
    backgroundColor: '#DCFCE7',
  },

  inactif: {
    backgroundColor: '#FEE2E2',
  },

  badgeText: {
    fontSize: 13,
    fontWeight: 'bold',
  },

  texteActif: {
    color: '#15803D',
  },

  texteInactif: {
    color: '#DC2626',
  },

  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    elevation: 2,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#172554',
    marginBottom: 18,
  },

  infoItem: {
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },

  label: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 6,
  },

  valeur: {
    fontSize: 16,
    fontWeight: '600',
    color: '#334155',
  },

  button: {
    backgroundColor: '#2563EB',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 22,
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

  editButton: {
  backgroundColor: '#2563EB',
  padding: 16,
  borderRadius: 10,
  alignItems: 'center',
  marginTop: 22,
},

editButtonText: {
  color: '#FFFFFF',
  fontSize: 16,
  fontWeight: 'bold',
},

statusButton: {
  padding: 16,
  borderRadius: 10,
  alignItems: 'center',
  marginTop: 22,
},

disableButton: {
  backgroundColor: '#DC2626',
},

activateButton: {
  backgroundColor: '#16A34A',
},

statusButtonText: {
  color: '#FFFFFF',
  fontSize: 16,
  fontWeight: 'bold',
},


});
