
import React from 'react';

import {
  View,
  Text,
  StyleSheet,
  Pressable
} from 'react-native';

export default function CarteEmploye({ employe, onPress }) {

  const estActif = employe.statut === 'Actif';

  return (

    <Pressable
      style={styles.carte}
      onPress={onPress}
    >

      <View style={styles.header}>

        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {employe.prenom[0]}{employe.nom[0]}
          </Text>
        </View>

        <View style={styles.informations}>

          <Text style={styles.nom}>
            {employe.prenom} {employe.nom}
          </Text>

          <Text style={styles.matricule}>
            {employe.matricule}
          </Text>

        </View>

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

      <View style={styles.separateur} />

      <Text style={styles.poste}>
        Poste : {employe.poste}
      </Text>

      <Text style={styles.departement}>
        Département : {employe.departement}
      </Text>

    </Pressable>

  );
}

const styles = StyleSheet.create({

  carte: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 14,
    marginBottom: 14,
    elevation: 2,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
  },

  avatarText: {
    color: '#2563EB',
    fontSize: 16,
    fontWeight: 'bold',
  },

  informations: {
    flex: 1,
    marginLeft: 12,
  },

  nom: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#172554',
  },

  matricule: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
  },

  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },

  actif: {
    backgroundColor: '#DCFCE7',
  },

  inactif: {
    backgroundColor: '#FEE2E2',
  },

  badgeText: {
    fontSize: 11,
    fontWeight: 'bold',
  },

  texteActif: {
    color: '#15803D',
  },

  texteInactif: {
    color: '#DC2626',
  },

  separateur: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 14,
  },

  poste: {
    fontSize: 13,
    color: '#334155',
    marginBottom: 6,
  },

  departement: {
    fontSize: 13,
    color: '#64748B',
  },

});
