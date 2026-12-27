const AUTH_ERROR_MESSAGES: Record<string, string> = {
  "auth/invalid-email": "Enter a valid email address.",
  "auth/user-disabled": "This account has been disabled. Contact support if you need help.",
  "auth/user-not-found": "No account was found with that email address.",
  "auth/wrong-password": "The email or password is incorrect.",
  "auth/invalid-credential": "The email or password is incorrect.",
  "auth/email-already-in-use": "An account with this email already exists. Try signing in instead.",
  "auth/weak-password": "Choose a stronger password with at least 8 characters.",
  "auth/too-many-requests": "Too many attempts. Wait a moment and try again.",
  "auth/network-request-failed": "Network error. Check your connection and try again.",
  "auth/missing-password": "Enter your password.",
  "auth/requires-recent-login": "Please sign in again to continue.",
  "auth/expired-action-code": "This reset link has expired. Request a new one.",
  "auth/invalid-action-code": "This reset link is invalid. Request a new one.",
  "auth/operation-not-allowed": "Email and password sign-in is not enabled for this project.",
};

export function getFirebaseErrorCode(error: unknown): string | null {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : null;
  }

  return null;
}

export function getAuthErrorMessage(error: unknown): string {
  const code = getFirebaseErrorCode(error);

  if (code && AUTH_ERROR_MESSAGES[code]) {
    return AUTH_ERROR_MESSAGES[code];
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}

export function getFirestoreErrorMessage(error: unknown): string {
  const code = getFirebaseErrorCode(error);

  if (code === "permission-denied") {
    return "You do not have permission to access this data.";
  }

  if (code === "unavailable") {
    return "The database is temporarily unavailable. Try again shortly.";
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "Unable to load data from the database.";
}
