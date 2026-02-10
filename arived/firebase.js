// ==========================================
// EMERGENCY NEUMÜNSTER - FIREBASE MODULE
// ==========================================

// Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyCsvCMRdtpoulfqIe7cbZn0uKXJ8w0NdVA",
  authDomain: "enm-server.firebaseapp.com",
  projectId: "enm-server",
  storageBucket: "enm-server.firebasestorage.app",
  messagingSenderId: "52626037866",
  appId: "1:52626037866:web:1dbf10d320ecd280affe13"
};
// Initialize Firebase
let app, auth, db;

function initFirebase() {
  try {
    app = firebase.initializeApp(firebaseConfig);
    auth = firebase.auth();
    db = firebase.firestore();
    console.log('Firebase initialized successfully');
    return true;
  } catch (error) {
    console.error('Firebase initialization error:', error);
    return false;
  }
}

// Authentication State Observer
function onAuthStateChanged(callback) {
  if (!auth) {
    console.error('Firebase Auth not initialized');
    return;
  }
  
  auth.onAuthStateChanged((user) => {
    if (user) {
      // User is signed in
      callback({
        isAuthenticated: true,
        user: {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || user.email.split('@')[0],
          photoURL: user.photoURL,
          emailVerified: user.emailVerified
        }
      });
    } else {
      // User is signed out
      callback({
        isAuthenticated: false,
        user: null
      });
    }
  });
}

// Login with Email and Password
async function loginWithEmail(email, password) {
  try {
    const userCredential = await auth.signInWithEmailAndPassword(email, password);
    return {
      success: true,
      user: userCredential.user,
      message: 'Login erfolgreich'
    };
  } catch (error) {
    let errorMessage = 'Login fehlgeschlagen';
    
    switch (error.code) {
      case 'auth/user-not-found':
        errorMessage = 'Benutzer nicht gefunden';
        break;
      case 'auth/wrong-password':
        errorMessage = 'Falsches Passwort';
        break;
      case 'auth/invalid-email':
        errorMessage = 'Ungültige E-Mail-Adresse';
        break;
      case 'auth/user-disabled':
        errorMessage = 'Dieser Account wurde deaktiviert';
        break;
      case 'auth/too-many-requests':
        errorMessage = 'Zu viele Anmeldeversuche. Bitte später erneut versuchen';
        break;
      default:
        errorMessage = error.message;
    }
    
    return {
      success: false,
      error: error.code,
      message: errorMessage
    };
  }
}

// Logout
async function logout() {
  try {
    await auth.signOut();
    return {
      success: true,
      message: 'Erfolgreich abgemeldet'
    };
  } catch (error) {
    return {
      success: false,
      error: error.code,
      message: 'Fehler beim Abmelden'
    };
  }
}

// Get Current User
function getCurrentUser() {
  if (!auth) return null;
  return auth.currentUser;
}

// Check if User is Staff (based on custom claims or Firestore)
async function isStaffMember(user) {
  if (!user) return false;
  
  try {
    // Option 1: Check custom claims
    const idTokenResult = await user.getIdTokenResult();
    if (idTokenResult.claims.staff) {
      return true;
    }
    
    // Option 2: Check Firestore
    const userDoc = await db.collection('users').doc(user.uid).get();
    if (userDoc.exists) {
      const userData = userDoc.data();
      return userData.role === 'staff' || userData.role === 'admin' || userData.role === 'moderator';
    }
    
    return false;
  } catch (error) {
    console.error('Error checking staff status:', error);
    return false;
  }
}

// Get User Role from Firestore
async function getUserRole(user) {
  if (!user) return null;
  
  try {
    const userDoc = await db.collection('users').doc(user.uid).get();
    if (userDoc.exists) {
      return userDoc.data().role || 'user';
    }
    return 'user';
  } catch (error) {
    console.error('Error getting user role:', error);
    return 'user';
  }
}

// Update User Profile in Firestore
async function updateUserProfile(userId, data) {
  try {
    await db.collection('users').doc(userId).set(data, { merge: true });
    return {
      success: true,
      message: 'Profil aktualisiert'
    };
  } catch (error) {
    return {
      success: false,
      error: error.code,
      message: 'Fehler beim Aktualisieren des Profils'
    };
  }
}

// Get User Data from Firestore
async function getUserData(userId) {
  try {
    const userDoc = await db.collection('users').doc(userId).get();
    if (userDoc.exists) {
      return {
        success: true,
        data: userDoc.data()
      };
    }
    return {
      success: false,
      message: 'Benutzer nicht gefunden'
    };
  } catch (error) {
    return {
      success: false,
      error: error.code,
      message: 'Fehler beim Laden der Benutzerdaten'
    };
  }
}

// Send Password Reset Email
async function sendPasswordReset(email) {
  try {
    await auth.sendPasswordResetEmail(email);
    return {
      success: true,
      message: 'Passwort-Reset-E-Mail wurde gesendet'
    };
  } catch (error) {
    let errorMessage = 'Fehler beim Senden der E-Mail';
    
    switch (error.code) {
      case 'auth/user-not-found':
        errorMessage = 'Keine E-Mail-Adresse gefunden';
        break;
      case 'auth/invalid-email':
        errorMessage = 'Ungültige E-Mail-Adresse';
        break;
    }
    
    return {
      success: false,
      error: error.code,
      message: errorMessage
    };
  }
}

// Require Authentication (redirect if not logged in)
function requireAuth(redirectUrl = 'index.html') {
  const user = getCurrentUser();
  if (!user) {
    window.location.href = redirectUrl;
    return false;
  }
  return true;
}

// Require Staff Role (redirect if not staff)
async function requireStaff(redirectUrl = 'index.html') {
  const user = getCurrentUser();
  if (!user) {
    window.location.href = redirectUrl;
    return false;
  }
  
  const isStaff = await isStaffMember(user);
  if (!isStaff) {
    window.location.href = redirectUrl;
    return false;
  }
  
  return true;
}

// Initialize Firebase when script loads
if (typeof firebase !== 'undefined') {
  initFirebase();
} else {
  console.error('Firebase SDK not loaded. Please include Firebase scripts in your HTML.');
}

// Export functions for use in other scripts
window.FirebaseAuth = {
  initFirebase,
  onAuthStateChanged,
  loginWithEmail,
  logout,
  getCurrentUser,
  isStaffMember,
  getUserRole,
  updateUserProfile,
  getUserData,
  sendPasswordReset,
  requireAuth,
  requireStaff
};