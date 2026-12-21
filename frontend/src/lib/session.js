import { createContext, useContext } from 'react';

export const SessionContext = createContext(null);

/** The signed-in account ({ id, nom, prenom, email, role, ... }). */
export const useMe = () => useContext(SessionContext);
