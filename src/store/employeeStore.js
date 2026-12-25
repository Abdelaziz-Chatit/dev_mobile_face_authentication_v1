
import { create } from 'zustand';

import { employeesData } from '../data/employeesData';

export const useEmployeeStore = create((set) => ({

  // Liste initiale des employés
  employes: employeesData,

  // Fonction pour ajouter un employé
  ajouterEmploye: (nouvelEmploye) =>
    set((state) => ({
      employes: [...state.employes, nouvelEmploye]
    })),
 
  // Fonction pour modifier un employé
  modifierEmploye: (id, informationsModifiees) =>
    set((state) => ({
      employes: state.employes.map((employe) =>
      employe.id === id
        ? { ...employe, ...informationsModifiees }
        : employe
    )
   })),

   // Fonction pour changer le statut d'un employé
 changerStatutEmploye: (id, nouveauStatut) =>
    set((state) => ({
      employes: state.employes.map((employe) =>
      employe.id === id
        ? { ...employe, statut: nouveauStatut }
        : employe
    )
  })),
   


}));
