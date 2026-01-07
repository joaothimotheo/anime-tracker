import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// ============================================
// 🔥 CONFIGURAÇÃO DO FIREBASE
// ============================================
// IMPORTANTE: Substitua com suas credenciais do Firebase Console
// Você pode também usar variáveis de ambiente (recomendado para produção)

const firebaseConfig = {
apiKey: "AIzaSyDkQJK0DON_cs-J1BMF5QWrSCAcDqRVLXU",
  authDomain: "animetracker-4445f.firebaseapp.com",
  projectId: "animetracker-4445f",
  storageBucket: "animetracker-4445f.firebasestorage.app",
  messagingSenderId: "848432028912",
  appId: "1:848432028912:web:2b05dbd15b0f5531bcb635",
  measurementId: "G-972BS3BHRQ"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);

// Exportar serviços
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);

// Configurações opcionais do Google Provider
googleProvider.setCustomParameters({
  prompt: 'select_account'
});
