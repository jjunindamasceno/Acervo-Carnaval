// ===================================================================
//  CONFIGURAÇÃO DO SERVIDOR (Firebase)
//  Enquanto estiver "null", o jogo roda em MODO TESTE: funciona só
//  neste navegador (várias abas = vários jogadores, e dá para adicionar
//  jogadores de teste). Para jogar com amigos pela internet, siga o
//  arquivo COMO-PUBLICAR.md e cole aqui o objeto que o Firebase mostrar.
// ===================================================================
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyD8j1s7GLzwd_8bVy7j4K5Y-t0VgR7fiu0",
  authDomain: "carnaval-quiz.firebaseapp.com",
  databaseURL: "https://carnaval-quiz-default-rtdb.firebaseio.com",
  projectId: "carnaval-quiz",
  storageBucket: "carnaval-quiz.firebasestorage.app",
  messagingSenderId: "1048800680208",
  appId: "1:1048800680208:web:cd30e0be06fe58ae122d95"
};

/* Exemplo de como fica depois de colar (os valores são do SEU projeto):
window.FIREBASE_CONFIG = {
  apiKey: "AIza...",
  authDomain: "quiz-carnaval-xxxx.firebaseapp.com",
  databaseURL: "https://quiz-carnaval-xxxx-default-rtdb.firebaseio.com",
  projectId: "quiz-carnaval-xxxx",
  storageBucket: "quiz-carnaval-xxxx.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};
*/
