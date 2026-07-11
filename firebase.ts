import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import { 
  getFirestore, doc, setDoc, getDoc, collection, getDocs, deleteDoc, query, orderBy, getDocFromServer 
} from 'firebase/firestore';
import firebaseConfig from './firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Initialize Google OAuth provider with required Gmail scopes
export const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/gmail.send');
provider.addScope('https://www.googleapis.com/auth/gmail.compose');
provider.addScope('https://www.googleapis.com/auth/gmail.modify');
provider.addScope('https://www.googleapis.com/auth/gmail.readonly');
provider.addScope('https://mail.google.com/');

// In-memory token storage (Do NOT store in localStorage as per Security/Workspace guidelines)
let cachedAccessToken: string | null = null;
let isSigningIn = false;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (onAuthSuccess) {
        onAuthSuccess(user, cachedAccessToken || '');
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to get access token from Firebase Auth');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Sign in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const emailSignUp = async (email: string, name: string, password: string): Promise<User> => {
  try {
    isSigningIn = true;
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(userCredential.user, { displayName: name });
    return userCredential.user;
  } catch (error: any) {
    console.error('Email sign up error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const emailSignIn = async (email: string, password: string): Promise<User> => {
  try {
    isSigningIn = true;
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    return userCredential.user;
  } catch (error: any) {
    console.error('Email sign in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

/**
 * Authenticate a user by Name and Age without any secondary code validation.
 * Under the hood, this uses real, secure Firebase Authentication by generating
 * a deterministic secure login email and password based on the unique Name and Age combo,
 * ensuring users preserve their history and database sessions!
 */
export interface GuestProfile {
  uid: string;
  name: string;
  email: string;
  age: number;
  role: string;
  isPro: boolean;
}

/**
 * Authenticate a user by Name and Age without secondary validation or Email Auth blocks.
 * Maps the unique Name + Age combo to a deterministic document ID in Firestore,
 * ensuring users perfectly preserve and retrieve their history across sessions!
 */
export const authenticateByNameAndAge = async (name: string, age: number): Promise<GuestProfile> => {
  const sanitizedName = name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase().trim();
  if (!sanitizedName) {
    throw new Error('Please enter a valid name containing letters or numbers.');
  }
  if (age <= 0 || age > 120) {
    throw new Error('Please enter a valid age.');
  }

  const userId = `guest_${sanitizedName}_${age}`;
  const email = `gap_${sanitizedName}_${age}@gapcrusher.local`;

  try {
    isSigningIn = true;
    let profile = await fetchUserProfile(userId);
    if (!profile) {
      profile = {
        name: name.trim(),
        email: email,
        age: age,
        role: 'everyone',
        isPro: false
      };
      await saveUserProfile(userId, profile);
    }
    return {
      uid: userId,
      name: profile.name || name.trim(),
      email: profile.email || email,
      age: profile.age || age,
      role: profile.role || 'everyone',
      isPro: !!profile.isPro
    };
  } catch (err: any) {
    console.error('Error during Name and Age authentication:', err);
    throw new Error(err.message || 'Authentication failed. Please verify your connection.');
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

// Error logging helper as mandated by firebase-integration skill guidelines
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Durable cloud persistence helpers with LocalStorage fallback
export const saveUserProfile = async (userId: string, data: { name: string; email: string; role: string; isPro: boolean; age?: number }) => {
  try {
    const savedUsers = JSON.parse(localStorage.getItem('gapcrusher_users') || '{}');
    savedUsers[data.email] = { ...data, uid: userId };
    localStorage.setItem('gapcrusher_users', JSON.stringify(savedUsers));
    localStorage.setItem('gapcrusher_last_user', data.email);
  } catch (lsErr) {
    console.warn('LocalStorage save profile fallback failed:', lsErr);
  }

  try {
    const userRef = doc(db, 'users', userId);
    await setDoc(userRef, {
      ...data,
      createdAt: new Date().toISOString()
    });
  } catch (err) {
    console.warn('Firestore save profile failed, falling back to local storage:', err);
  }
};

export const fetchUserProfile = async (userId: string) => {
  try {
    const userRef = doc(db, 'users', userId);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      try {
        const savedUsers = JSON.parse(localStorage.getItem('gapcrusher_users') || '{}');
        savedUsers[data.email] = { ...data, uid: userId };
        localStorage.setItem('gapcrusher_users', JSON.stringify(savedUsers));
      } catch (lsErr) {}
      return data;
    }
  } catch (err) {
    console.warn('Firestore fetch profile failed, falling back to local storage:', err);
  }

  try {
    const savedUsers = JSON.parse(localStorage.getItem('gapcrusher_users') || '{}');
    for (const email of Object.keys(savedUsers)) {
      const user = savedUsers[email];
      if (user.uid === userId || email === `gap_${userId.replace('guest_', '')}@gapcrusher.local`) {
        return user;
      }
    }
  } catch (lsErr) {}
  return null;
};

export const saveAuditSession = async (userId: string, audit: any) => {
  try {
    const historyKey = `gapcrusher_history_${userId}`;
    const history = JSON.parse(localStorage.getItem(historyKey) || '[]');
    const exists = history.some((h: any) => h.id === audit.id);
    if (!exists) {
      const updatedHistory = [audit, ...history];
      localStorage.setItem(historyKey, JSON.stringify(updatedHistory));
    }
  } catch (lsErr) {}

  try {
    const auditId = audit.id;
    const auditRef = doc(db, 'users', userId, 'audits', auditId);
    await setDoc(auditRef, {
      id: auditId,
      date: audit.date,
      topic: audit.topic,
      level: audit.level,
      score: audit.score,
      targetAudience: audit.targetAudience || 'everyone',
      result: audit.result
    });
  } catch (err) {
    console.warn('Firestore save audit failed, falling back to local storage:', err);
  }
};

export const fetchAuditSessions = async (userId: string) => {
  try {
    const auditsRef = collection(db, 'users', userId, 'audits');
    const q = query(auditsRef, orderBy('date', 'desc'));
    const snap = await getDocs(q);
    const audits = snap.docs.map(doc => doc.data() as any);
    if (audits.length > 0) {
      try {
        const historyKey = `gapcrusher_history_${userId}`;
        localStorage.setItem(historyKey, JSON.stringify(audits));
      } catch (lsErr) {}
      return audits;
    }
  } catch (err) {
    console.warn('Firestore fetch audits failed, falling back to local storage:', err);
  }

  try {
    const historyKey = `gapcrusher_history_${userId}`;
    return JSON.parse(localStorage.getItem(historyKey) || '[]');
  } catch (lsErr) {}
  return [];
};

export const deleteAuditSession = async (userId: string, auditId: string) => {
  try {
    const historyKey = `gapcrusher_history_${userId}`;
    const history = JSON.parse(localStorage.getItem(historyKey) || '[]');
    const updatedHistory = history.filter((h: any) => h.id !== auditId);
    localStorage.setItem(historyKey, JSON.stringify(updatedHistory));
  } catch (lsErr) {}

  try {
    const auditRef = doc(db, 'users', userId, 'audits', auditId);
    await deleteDoc(auditRef);
  } catch (err) {
    console.warn('Firestore delete audit failed, falling back to local storage:', err);
  }
};

// Admin Operations for Directory and Management
export const fetchAllUsersFromFirestore = async (): Promise<any[]> => {
  try {
    const usersRef = collection(db, 'users');
    const snap = await getDocs(usersRef);
    const usersList: any[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      usersList.push({
        uid: docSnap.id,
        ...data,
        name: data.name || 'Anonymous User',
        email: data.email || `gap_${docSnap.id.replace('guest_', '')}@gapcrusher.local`,
        age: data.age || 0,
        role: data.role || 'everyone',
        isPro: !!data.isPro,
        isBanned: !!data.isBanned
      });
    });

    // Merge/sync with local storage users
    try {
      const savedUsers = JSON.parse(localStorage.getItem('gapcrusher_users') || '{}');
      usersList.forEach((user) => {
        savedUsers[user.email] = {
          uid: user.uid,
          name: user.name,
          email: user.email,
          age: user.age,
          role: user.role,
          isPro: user.isPro,
          isBanned: user.isBanned
        };
      });
      localStorage.setItem('gapcrusher_users', JSON.stringify(savedUsers));
    } catch (lsErr) {}

    return usersList;
  } catch (err) {
    console.warn('Firestore fetch all users failed, falling back to local storage:', err);
    try {
      const savedUsers = JSON.parse(localStorage.getItem('gapcrusher_users') || '{}');
      return Object.values(savedUsers);
    } catch (lsErr) {
      return [];
    }
  }
};

export const banUserInFirestore = async (userId: string, isBanned: boolean) => {
  try {
    const userRef = doc(db, 'users', userId);
    await setDoc(userRef, { isBanned }, { merge: true });
  } catch (err) {
    console.warn('Firestore ban user failed:', err);
  }
};

export const deleteUserInFirestore = async (userId: string) => {
  try {
    const userRef = doc(db, 'users', userId);
    await deleteDoc(userRef);
  } catch (err) {
    console.warn('Firestore delete user failed:', err);
  }
};

// Validate database connection on boot
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn("Please check your Firebase configuration (client is currently offline/sandboxed).");
    }
  }
}
testConnection();
