// Firebase Configuration
// IMPORTANT: Replace these values with your actual Firebase project credentials
// You can find these in your Firebase Console -> Project Settings -> General -> Your apps

const firebaseConfig = {
  apiKey: "AIzaSyCsvCMRdtpoulfqIe7cbZn0uKXJ8w0NdVA",
  authDomain: "enm-server.firebaseapp.com",
  databaseURL: "https://enm-server-default-rtdb.europe-west1.firebasedatabase.app", // Add this line
  projectId: "enm-server",
  storageBucket: "enm-server.firebasestorage.app",
  messagingSenderId: "52626037866",
  appId: "1:52626037866:web:1dbf10d320ecd280affe13"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize Firebase services
const auth = firebase.auth();
const database = firebase.database();

// Export for use in other files
window.firebaseAuth = auth;
window.firebaseDatabase = database;

console.log("Firebase initialized successfully");