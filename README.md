# 📺 AnimeTrack - Rastreador de Animes

Acompanhe seus animes favoritos, pule episódios filler e sincronize seu progresso na nuvem com Firebase!

## ✨ Features

- 🔐 **Autenticação com Google** - Login seguro e rápido
- ☁️ **Sincronização em Tempo Real** - Dados salvos no Firestore
- 🎯 **Detecção Automática de Fillers** - Busca informações do AnimeFillerList
- 📊 **Estatísticas Detalhadas** - Acompanhe seu progresso
- 📱 **Totalmente Responsivo** - Funciona em desktop, tablet e mobile
- 🎨 **UI Moderna** - Design elegante com Tailwind CSS

## 🚀 Deploy na Vercel

### Opção 1: Deploy Direto pelo GitHub (Recomendado)

1. **Criar Repositório no GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/seu-usuario/anime-tracker.git
   git push -u origin main
   ```

2. **Acessar Vercel**
   - Vá para [vercel.com](https://vercel.com)
   - Clique em **"Add New Project"**
   - Importe seu repositório do GitHub
   - Vercel detectará automaticamente que é um projeto Vite

3. **Configurar Variáveis de Ambiente**
   Na página de configuração do projeto, adicione estas variáveis:
   ```
   VITE_FIREBASE_API_KEY=sua_api_key
   VITE_FIREBASE_AUTH_DOMAIN=seu-projeto.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=seu-projeto-id
   VITE_FIREBASE_STORAGE_BUCKET=seu-projeto.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
   VITE_FIREBASE_APP_ID=1:123456789:web:abc123
   ```

4. **Deploy!**
   - Clique em **"Deploy"**
   - Aguarde alguns minutos
   - Seu site estará no ar! 🎉

### Opção 2: Deploy via Vercel CLI

1. **Instalar Vercel CLI**
   ```bash
   npm install -g vercel
   ```

2. **Login na Vercel**
   ```bash
   vercel login
   ```

3. **Deploy**
   ```bash
   vercel
   ```

4. **Configurar Variáveis de Ambiente**
   ```bash
   vercel env add VITE_FIREBASE_API_KEY
   vercel env add VITE_FIREBASE_AUTH_DOMAIN
   vercel env add VITE_FIREBASE_PROJECT_ID
   vercel env add VITE_FIREBASE_STORAGE_BUCKET
   vercel env add VITE_FIREBASE_MESSAGING_SENDER_ID
   vercel env add VITE_FIREBASE_APP_ID
   ```

5. **Deploy para Produção**
   ```bash
   vercel --prod
   ```

## 🔥 Configuração do Firebase

### 1. Criar Projeto Firebase
1. Acesse [Firebase Console](https://console.firebase.google.com/)
2. Clique em "Adicionar projeto"
3. Siga os passos de criação

### 2. Configurar Autenticação
1. Vá em **Authentication** > **Sign-in method**
2. Habilite **Google**
3. Configure o email de suporte

### 3. Configurar Firestore
1. Vá em **Firestore Database**
2. Crie o banco em modo **produção**
3. Configure as regras:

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

### 4. Adicionar Domínio Autorizado
1. Vá em **Authentication** > **Settings** > **Authorized domains**
2. Adicione seu domínio Vercel: `seu-projeto.vercel.app`

### 5. Pegar Credenciais
1. Vá em **Configurações do Projeto** (ícone de engrenagem)
2. Role até **Seus aplicativos**
3. Copie as credenciais do `firebaseConfig`

## 💻 Desenvolvimento Local

1. **Instalar dependências**
   ```bash
   npm install
   ```

2. **Configurar variáveis de ambiente**
   ```bash
   cp .env.example .env
   # Edite .env com suas credenciais
   ```

3. **Rodar em desenvolvimento**
   ```bash
   npm run dev
   ```

4. **Build para produção**
   ```bash
   npm run build
   ```

5. **Preview do build**
   ```bash
   npm run preview
   ```

## 📁 Estrutura do Projeto

```
anime-tracker/
├── src/
│   ├── App.jsx          # Componente principal
│   ├── main.jsx         # Entry point
│   ├── index.css        # Estilos globais
│   └── firebase.js      # Configuração Firebase
├── public/              # Arquivos estáticos
├── index.html           # HTML principal
├── package.json         # Dependências
├── vite.config.js       # Configuração Vite
├── tailwind.config.js   # Configuração Tailwind
└── .env.example         # Exemplo de variáveis
```

## 🔧 Tecnologias

- **React 18** - UI Library
- **Vite** - Build Tool
- **Firebase** - Backend (Auth + Firestore)
- **Tailwind CSS** - Styling
- **Lucide React** - Icons
- **Vercel** - Hosting

## 📝 Licença

MIT License - Sinta-se livre para usar como quiser!

## 🤝 Contribuindo

Pull requests são bem-vindos! Para grandes mudanças, abra uma issue primeiro.

---

Feito com ❤️ e muito anime 📺
