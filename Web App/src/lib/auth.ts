import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase";
import { createUserProfile, logActivity } from "@/lib/firestore";
import type { LoginInput, RegisterInput } from "@/types";

export function subscribeToAuthChanges(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(getFirebaseAuth(), callback);
}

export async function registerUser(input: RegisterInput): Promise<User> {
  const auth = getFirebaseAuth();
  const credential = await createUserWithEmailAndPassword(
    auth,
    input.email.trim(),
    input.password,
  );

  const displayName = `${input.firstName.trim()} ${input.lastName.trim()}`.trim();
  await updateProfile(credential.user, { displayName });
  await sendEmailVerification(credential.user);

  try {
    await createUserProfile(credential.user.uid, {
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      email: input.email.trim(),
    });

    await logActivity(credential.user.uid, {
      type: "account_created",
      message: "Account created",
    });
  } catch {
    // The account and verification email are already created. Profile writes can
    // retry after Firestore rules are available.
  }

  return credential.user;
}

export async function loginUser(input: LoginInput): Promise<User> {
  const auth = getFirebaseAuth();
  await setPersistence(
    auth,
    input.rememberMe ? browserLocalPersistence : browserSessionPersistence,
  );

  const credential = await signInWithEmailAndPassword(
    auth,
    input.email.trim(),
    input.password,
  );

  return credential.user;
}

export async function logoutUser(): Promise<void> {
  await signOut(getFirebaseAuth());
}

export async function requestPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(getFirebaseAuth(), email.trim());
}

export async function resendVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function reloadCurrentUser(): Promise<User | null> {
  const user = getFirebaseAuth().currentUser;

  if (!user) {
    return null;
  }

  await user.reload();
  return getFirebaseAuth().currentUser;
}
