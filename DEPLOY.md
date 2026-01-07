# 🚀 GUIA RÁPIDO - DEPLOY NA VERCEL

## 📋 Pré-requisitos

- Conta no GitHub (gratuita)
- Conta na Vercel (gratuita)
- Projeto Firebase configurado (veja instruções abaixo)

---

## 🔥 PASSO 1: Configurar Firebase (5 minutos)

### 1.1 Criar Projeto
1. Acesse: https://console.firebase.google.com
2. Clique em **"Adicionar projeto"**
3. Nome: `anime-tracker` (ou o que preferir)
4. Desabilite Google Analytics
5. Clique em **"Criar projeto"**

### 1.2 Adicionar App Web
1. Na página inicial do projeto, clique no ícone **</>** (Web)
2. Nome do app: `AnimeTracker Web`
3. **NÃO** marque Firebase Hosting
4. Clique em **"Registrar app"**
5. **COPIE as credenciais** (vamos usar depois):

```javascript
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "anime-tracker-xxx.firebaseapp.com",
  projectId: "anime-tracker-xxx",
  storageBucket: "anime-tracker-xxx.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
};
```

### 1.3 Habilitar Autenticação Google
1. Menu lateral → **Authentication**
2. Clique em **"Get Started"**
3. Aba **"Sign-in method"**
4. Clique em **Google**
5. Clique no botão **"Enable"**
6. Email de suporte: seu email
7. Clique em **"Save"**

### 1.4 Criar Firestore Database
1. Menu lateral → **Firestore Database**
2. Clique em **"Create database"**
3. Escolha: **"Start in production mode"**
4. Localização: `southamerica-east1` (São Paulo)
5. Clique em **"Enable"**

### 1.5 Configurar Regras do Firestore
1. Aba **"Rules"**
2. Cole este código:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

3. Clique em **"Publish"**

✅ **Firebase configurado!**

---

## 💻 PASSO 2: Preparar Código (2 minutos)

### 2.1 Editar Credenciais do Firebase

Abra o arquivo: `src/firebase.js`

Substitua as credenciais pelas que você copiou no Passo 1.2:

```javascript
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "COLE_SUA_API_KEY_AQUI",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "seu-projeto.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "seu-projeto-id",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "seu-projeto.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "123456789",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:123456789:web:abc123"
};
```

---

## 🐙 PASSO 3: Subir para o GitHub (3 minutos)

### 3.1 Criar Repositório no GitHub
1. Acesse: https://github.com/new
2. Nome do repositório: `anime-tracker`
3. Deixe **público** ou **privado** (como preferir)
4. **NÃO** inicialize com README
5. Clique em **"Create repository"**

### 3.2 Subir o Código

Abra o terminal na pasta do projeto e execute:

```bash
# Inicializar Git
git init

# Adicionar todos os arquivos
git add .

# Fazer primeiro commit
git commit -m "Initial commit: AnimeTracker v2.0"

# Conectar com GitHub (SUBSTITUA seu-usuario pelo seu usuário)
git remote add origin https://github.com/seu-usuario/anime-tracker.git

# Enviar para o GitHub
git branch -M main
git push -u origin main
```

✅ **Código no GitHub!**

---

## 🚀 PASSO 4: Deploy na Vercel (3 minutos)

### 4.1 Criar Conta na Vercel
1. Acesse: https://vercel.com/signup
2. Clique em **"Continue with GitHub"**
3. Autorize a Vercel a acessar seus repositórios

### 4.2 Importar Projeto
1. No dashboard da Vercel, clique em **"Add New..."** → **"Project"**
2. Encontre o repositório `anime-tracker`
3. Clique em **"Import"**

### 4.3 Configurar Variáveis de Ambiente
Na seção **"Environment Variables"**, adicione:

```
VITE_FIREBASE_API_KEY = AIza... (cole aqui)
VITE_FIREBASE_AUTH_DOMAIN = seu-projeto.firebaseapp.com
VITE_FIREBASE_PROJECT_ID = seu-projeto-id
VITE_FIREBASE_STORAGE_BUCKET = seu-projeto.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID = 123456789
VITE_FIREBASE_APP_ID = 1:123456789:web:abc123
```

### 4.4 Deploy!
1. Clique em **"Deploy"**
2. Aguarde 1-2 minutos
3. 🎉 **SEU SITE ESTÁ NO AR!**

A Vercel vai te dar uma URL tipo: `https://anime-tracker-xxx.vercel.app`

---

## 🔧 PASSO 5: Configurar Domínio Autorizado (1 minuto)

### Volte ao Firebase Console

1. **Authentication** → **Settings** → **Authorized domains**
2. Clique em **"Add domain"**
3. Cole a URL da Vercel (ex: `anime-tracker-xxx.vercel.app`)
4. Clique em **"Add"**

✅ **TUDO PRONTO!**

---

## 🎯 TESTANDO

1. Acesse a URL da Vercel
2. Clique em **"Entrar com Google"**
3. Faça login com sua conta Google
4. Adicione um anime
5. Marque alguns episódios
6. Faça logout e login novamente
7. Seus dados devem estar salvos! 🎉

---

## 🔄 ATUALIZAÇÕES FUTURAS

Sempre que você fizer alterações no código:

```bash
git add .
git commit -m "Descrição da alteração"
git push
```

A Vercel vai fazer deploy automaticamente! 🚀

---

## 🐛 Problemas Comuns

### "Firebase not initialized"
- Verifique se as credenciais estão corretas
- Confirme que adicionou as variáveis de ambiente na Vercel

### "Permission denied" no Firestore
- Verifique as regras do Firestore
- Confirme que o usuário está autenticado

### Login não funciona
- Adicione o domínio Vercel nos "Authorized domains" do Firebase
- Verifique se habilitou o Google Sign-in no Firebase

### Build falha na Vercel
- Verifique se o arquivo `package.json` está correto
- Confirme que todas as variáveis de ambiente foram adicionadas

---

## 📞 Suporte

Se tiver problemas:
1. Verifique o console do navegador (F12)
2. Verifique os logs da Vercel
3. Verifique os logs do Firebase Console

---

**Feito com ❤️ e muito anime! 📺**
