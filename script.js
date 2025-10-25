'use strict';

document.addEventListener('DOMContentLoaded', () => {

  /* =======================
     Références DOM
     ======================= */
  const questionEl = document.getElementById('question');
  const answersEl = document.getElementById('answers');
  const nextBtn = document.getElementById('next-btn');
  const skipBtn = document.getElementById('skip-btn');
  const timerText = document.getElementById('timer-text');
  const circle = document.querySelector('.timer-progress');
  const scoreEl = document.getElementById('score');
  const levelTitleEl = document.getElementById('level-title');
  const endScreen = document.getElementById('end-screen');
  const quizContainer = document.getElementById('quiz-container');
  const finalScoreEl = document.getElementById('final-score');
  const badgeEl = document.getElementById('badge');
  const learningBox = document.getElementById('learning-box');
  const explanationText = document.getElementById('explanation-text');
  const confettiCanvas = document.getElementById('confetti');

  const profileModal = document.getElementById('profile-modal');
  const profileNameInput = document.getElementById('profile-name');
  const profileEmojiInput = document.getElementById('profile-emoji');
  const usernameDisplay = document.getElementById('username-display');
  const xpDisplay = document.getElementById('xp-display');

  const leaderboardModal = document.getElementById('leaderboard-modal');
  const leaderboardList = document.getElementById('leaderboard-list');
  const leaderboardModalList = document.getElementById('leaderboard-modal-list');

  const gotoLeaderboardBtn = document.getElementById('goto-leaderboard');
  const closeLeaderboardBtn = document.getElementById('close-leaderboard');

  const startRegularBtn = document.getElementById('btn-start-regular');
  const startBattleBtn = document.getElementById('btn-start-battle');
  const voiceBtn = document.getElementById('voice-btn');
  const themeBtn = document.getElementById('theme-btn');
  const restartBtn = document.getElementById('restart-btn');

  /* =======================
     Configuration quiz (exemples)
     ======================= */
  const levels = [
    {
      level: 1,
      name: "Bases du Web 🌐",
      questions: [
        { question: "Quel langage est utilisé pour créer des pages web interactives ?", answers: ["PHP","JavaScript","Python","C++"], correct: 1, explanation: "JavaScript s'exécute côté navigateur et rend les pages interactives." },
        { question: "Quelle balise HTML contient le titre de la page ?", answers: ["<title>","<h1>","<head>","<header>"], correct: 0, explanation: "La balise <title> se place dans <head> et définit le titre affiché par le navigateur." },
        { question: "Quel attribut définit l'URL d'un lien ?", answers: ["src","href","link","ref"], correct: 1, explanation: "L'attribut href fournit l'URL utilisée par la balise <a>." }
      ],
      requiredScore: 2
    },
    {
      level: 2,
      name: "JS & PHP Avancé ⚡",
      questions: [
        { question: "Comment déclare-t-on une fonction en JS ?", answers: ["function maFonction()","def maFonction()","fun maFonction()","func maFonction()"], correct: 0, explanation: "La syntaxe function nom() { ... } est classique en JS." },
        { question: "Comment récupère-t-on un élément par ID en JS ?", answers: ["getElement()","getElementById()","querySelectorId()","getById()"], correct: 1, explanation: "document.getElementById('id') renvoie l'élément." },
        { question: "Quelle commande PHP affiche du texte ?", answers: ["echo","print","write","show"], correct: 0, explanation: "echo est utilisée pour afficher du contenu en PHP." }
      ],
      requiredScore: 2
    }
  ];

  /* =======================
     State global
     ======================= */
  let currentLevelIndex = 0;
  let currentQuestionIndex = 0;
  let score = 0;
  let timerInterval = null;
  const timePerQuestion = 15;
  let questionStartTime = 0;
  let answeredTimes = [];
  let xp = 0;
  let battleModeActive = false;
  let battleQuestions = [];

  /* Circle SVG config (pour timer) */
  const radius = circle.r.baseVal.value;
  const circumference = 2 * Math.PI * radius;
  circle.style.strokeDasharray = `${circumference}`;
  circle.style.strokeDashoffset = `${circumference}`;

  /* =======================
     Profil & LocalStorage
     ======================= */
  function loadProfile() {
    try { return JSON.parse(localStorage.getItem('quiz_profile')); }
    catch (e) { return null; }
  }
  function saveProfile(p) {
    localStorage.setItem('quiz_profile', JSON.stringify(p));
  }
  let user = loadProfile() || { name: "Invité", emoji: "🙂", xp: 0 };
  function applyProfileToUI() {
    usernameDisplay.textContent = `${user.emoji || ''} ${user.name || 'Invité'}`;
    xp = user.xp || 0;
    xpDisplay.textContent = `XP: ${xp}`;
    updateProgressUI();
  }
  applyProfileToUI();

  document.getElementById('edit-profile-btn').addEventListener('click', () => {
    profileNameInput.value = user.name || '';
    profileEmojiInput.value = user.emoji || '';
    profileModal.classList.remove('hidden');
  });
  document.getElementById('close-profile').addEventListener('click', () => profileModal.classList.add('hidden'));
  document.getElementById('save-profile').addEventListener('click', () => {
    user.name = profileNameInput.value.trim() || 'Invité';
    user.emoji = profileEmojiInput.value.trim() || '🙂';
    user.xp = xp;
    saveProfile(user);
    applyProfileToUI();
    profileModal.classList.add('hidden');
    showNotification("Profil mis à jour avec succès!");
  });

  /* =======================
     Leaderboard
     ======================= */
  function getLeaderboard() {
    try { return JSON.parse(localStorage.getItem('leaderboard') || '[]'); }
    catch (e) { return []; }
  }
  function setLeaderboard(lb) {
    localStorage.setItem('leaderboard', JSON.stringify(lb));
  }
  function updateLeaderboard(name, scoreValue) {
    let lb = getLeaderboard();
    lb.push({ name, score: scoreValue, date: new Date().toISOString() });
    lb.sort((a,b) => b.score - a.score || new Date(b.date) - new Date(a.date));
    lb = lb.slice(0, 10);
    setLeaderboard(lb);
    renderLeaderboard();
  }
  function renderLeaderboard() {
    const lb = getLeaderboard();
    leaderboardList.innerHTML = lb.map((item, index) => 
      `<li>${index + 1}. ${item.name} — ${item.score}</li>`
    ).join('') || '<li>(vide)</li>';
    leaderboardModalList.innerHTML = lb.map(item => 
      `<li>${item.name} — ${item.score} — ${new Date(item.date).toLocaleString()}</li>`
    ).join('') || '<li>(vide)</li>';
  }
  renderLeaderboard();

  gotoLeaderboardBtn.addEventListener('click', () => leaderboardModal.classList.remove('hidden'));
  closeLeaderboardBtn.addEventListener('click', () => leaderboardModal.classList.add('hidden'));

  /* =======================
     Statistiques (Chart.js)
     ======================= */
  let statsChart = null;
  function showStatsAndChart() {
    const total = answeredTimes.length;
    const avg = total ? (answeredTimes.reduce((a,b)=>a+b,0)/total).toFixed(1) : 0;
    const correct = score;
    const percent = total ? Math.round((correct/total)*100) : 0;
    document.getElementById('stats-list').innerHTML = `
      <p>Questions répondues : ${total}</p>
      <p>Bonnes réponses : ${correct}</p>
      <p>Précision : ${percent}%</p>
      <p>Temps moyen par Q : ${avg}s</p>
      <p>Niveau atteint : ${levels[currentLevelIndex].level}</p>
    `;

    const ctx = document.getElementById('stats-chart').getContext('2d');
    if (statsChart) statsChart.destroy();
    statsChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: answeredTimes.map((_,i)=>`Q${i+1}`),
        datasets: [{ 
          label: 'Temps (s)', 
          data: answeredTimes,
          backgroundColor: 'rgba(67, 97, 238, 0.7)',
          borderColor: 'rgba(67, 97, 238, 1)',
          borderWidth: 1
        }]
      },
      options: { 
        responsive: true, 
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            title: {
              display: true,
              text: 'Secondes'
            }
          }
        }
      }
    });
  }

  /* =======================
     Timer
     ======================= */
  function setCircleProgress(valueFraction) {
    const offset = circumference * (1 - valueFraction);
    circle.style.strokeDashoffset = offset;
  }
  function startTimer(seconds = timePerQuestion) {
    clearInterval(timerInterval);
    let timeLeft = seconds;
    timerText.textContent = `${timeLeft}s`;
    setCircleProgress(1);
    questionStartTime = Date.now();
    timerInterval = setInterval(() => {
      timeLeft--;
      if (timeLeft < 0) timeLeft = 0;
      timerText.textContent = `${timeLeft}s`;
      setCircleProgress(timeLeft / seconds);
      if (timeLeft <= 0) {
        clearInterval(timerInterval);
        selectAnswer(-1); // timeout => incorrect
      }
    }, 1000);
  }

  /* =======================
     Afficher question
     ======================= */
  function showQuestion() {
    learningBox.classList.add('hidden');
    nextBtn.classList.add('hidden');

    let qObj;
    if (battleModeActive) {
      if (currentQuestionIndex >= battleQuestions.length) { endQuiz(); return; }
      qObj = battleQuestions[currentQuestionIndex];
      levelTitleEl.textContent = `Mode Battle • Question ${currentQuestionIndex+1}/${battleQuestions.length}`;
    } else {
      const level = levels[currentLevelIndex];
      qObj = level.questions[currentQuestionIndex];
      levelTitleEl.textContent = `Niveau ${level.level} : ${level.name}`;
    }

    questionEl.classList.add('fade');
    setTimeout(()=> {
      questionEl.classList.remove('fade');
      questionEl.classList.add('fade-in');
    }, 350);

    questionEl.textContent = qObj.question;
    answersEl.innerHTML = '';
    qObj.answers.forEach((a,i) => {
      const btn = document.createElement('div');
      btn.textContent = a;
      btn.className = 'answer fade-in';
      btn.tabIndex = 0;
      btn.addEventListener('click', () => {
        if (!btn.classList.contains('correct') && !btn.classList.contains('wrong')) selectAnswer(i);
      });
      answersEl.appendChild(btn);
    });

    skipBtn.disabled = false;
    const seconds = battleModeActive ? Math.min(12, timePerQuestion) : timePerQuestion;
    startTimer(seconds);

    // Speech synthesis: lire la question (silencieux si non supporté)
    if ('speechSynthesis' in window) {
      const utter = new SpeechSynthesisUtterance(qObj.question);
      utter.lang = 'fr-FR';
      speechSynthesis.cancel();
      speechSynthesis.speak(utter);
    }
  }

  /* =======================
     Selection réponse
     ======================= */
  function selectAnswer(i) {
    clearInterval(timerInterval);
    const answeredTime = (Date.now() - questionStartTime) / 1000;
    answeredTimes.push(Number(answeredTime.toFixed(1)));

    const qObj = battleModeActive ? battleQuestions[currentQuestionIndex] : levels[currentLevelIndex].questions[currentQuestionIndex];

    const buttons = Array.from(document.querySelectorAll('.answer'));
    buttons.forEach((btn, idx) => {
      btn.classList.remove('hover'); // sécurité
      if (idx === qObj.correct) btn.classList.add('correct');
      if (idx === i && idx !== qObj.correct) btn.classList.add('wrong');
      // désactiver clic
      btn.onclick = null;
      btn.tabIndex = -1;
    });

    if (i === qObj.correct) {
      score++;
      xp += 10;
      showNotification("Bonne réponse ! +10 XP 🎉");
    } else {
      if (qObj.explanation) {
        explanationText.textContent = qObj.explanation;
        learningBox.classList.remove('hidden');
      }
      xp = Math.max(0, xp - 2);
    }

    updateXPAndProfile();
    scoreEl.textContent = `Score : ${score}`;
    nextBtn.classList.remove('hidden');
  }

  nextBtn.addEventListener('click', () => {
    goNext();
  });

  skipBtn.addEventListener('click', () => {
    // marquer comme manqué
    selectAnswer(-1);
    setTimeout(()=> goNext(), 600);
  });

  function goNext() {
    nextBtn.classList.add('hidden');
    currentQuestionIndex++;
    const isEnd = battleModeActive ? currentQuestionIndex >= battleQuestions.length : currentQuestionIndex >= levels[currentLevelIndex].questions.length;
    if (!isEnd) {
      showQuestion();
    } else {
      if (!battleModeActive) {
        const level = levels[currentLevelIndex];
        if (score >= level.requiredScore && currentLevelIndex < levels.length - 1) {
          currentLevelIndex++;
          currentQuestionIndex = 0;
          showNotification(`🎉 Bravo ! Vous passez au niveau ${levels[currentLevelIndex].level} !`);
          showQuestion();
        } else {
          endQuiz();
        }
      } else {
        endQuiz();
      }
    }
  }

  /* =======================
     Fin du quiz
     ======================= */
  function endQuiz() {
    clearInterval(timerInterval);
    quizContainer.classList.add('hidden');
    endScreen.classList.remove('hidden');
    finalScoreEl.textContent = `Votre score : ${score}`;
    showBadge(score);
    showStatsAndChart();
    updateLeaderboard(user.name, score);
    launchConfetti();
  }

  document.getElementById('restart-btn').addEventListener('click', restartQuiz);

  function restartQuiz() {
    score = 0;
    currentLevelIndex = 0;
    currentQuestionIndex = 0;
    answeredTimes = [];
    battleModeActive = false;
    battleQuestions = [];
    quizContainer.classList.remove('hidden');
    endScreen.classList.add('hidden');
    scoreEl.textContent = 'Score : 0';
    renderLeaderboard();
    showQuestion();
  }

  /* =======================
     Badges & confetti
     ======================= */
  function showBadge(scoreVal) {
    let text = "";
    if (scoreVal < 3) text = "💡 Débutant Curieux";
    else if (scoreVal < 6) text = "⚡ Apprenti du Web";
    else if (scoreVal < 9) text = "🔥 Code Warrior";
    else text = "👑 Maître du Code !";
    badgeEl.textContent = text;
    badgeEl.classList.remove('hidden');
  }

  function launchConfetti() {
    try {
      const canvas = confettiCanvas;
      const ctx = canvas.getContext('2d');
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const confettis = Array.from({ length: 120 }).map(() => ({
        x: Math.random() * canvas.width,
        y: Math.random() * -canvas.height,
        r: Math.random() * 6 + 2,
        d: Math.random() * 3 + 2,
        tilt: Math.random()*10-5,
        color: `hsl(${Math.random()*360},70%,60%)`
      }));
      let running = true;
      function draw(){
        if (!running) return;
        ctx.clearRect(0,0,canvas.width,canvas.height);
        confettis.forEach(c=>{
          ctx.beginPath();
          ctx.ellipse(c.x, c.y, c.r, c.r/2, c.tilt, 0, Math.PI*2);
          ctx.fillStyle = c.color;
          ctx.fill();
        });
        confettis.forEach(c=>{
          c.y += c.d;
          c.x += Math.sin(c.y/10);
          if (c.y > canvas.height) { c.y = -10; c.x = Math.random() * canvas.width; }
        });
        requestAnimationFrame(draw);
      }
      draw();
      setTimeout(()=>{ running = false; ctx.clearRect(0,0,canvas.width,canvas.height); }, 4800);
    } catch(e) { /* silent */ }
  }

  /* =======================
     Mode Battle
     ======================= */
  startBattleBtn.addEventListener('click', startBattle);
  startRegularBtn.addEventListener('click', () => { battleModeActive = false; restartQuiz(); });

  function startBattle() {
    const allQuestions = levels.flatMap(l => l.questions.map(q => ({...q})));
    const shuffled = allQuestions.sort(()=>0.5 - Math.random());
    battleQuestions = shuffled.slice(0, Math.min(10, shuffled.length));
    battleModeActive = true;
    currentQuestionIndex = 0;
    score = 0;
    answeredTimes = [];
    quizContainer.classList.remove('hidden');
    endScreen.classList.add('hidden');
    showQuestion();
    showNotification("Mode Battle activé! Préparez-vous!");
  }

  /* =======================
     Voice recognition (optionnel)
     ======================= */
  let recognition = null;
  if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SR();
    recognition.lang = 'fr-FR';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (e) => {
      const spoken = e.results[0][0].transcript.toLowerCase();
      const buttons = Array.from(document.querySelectorAll('.answer'));
      buttons.forEach((btn, i) => {
        const txt = btn.textContent.toLowerCase();
        if (txt.includes(spoken) || spoken.includes(txt) || spoken.includes((i+1).toString())) {
          if (!btn.classList.contains('correct') && !btn.classList.contains('wrong')) selectAnswer(i);
        }
      });
    };
    recognition.onerror = (e)=> console.warn('Speech error', e);
  }

  voiceBtn.addEventListener('click', () => {
    if (!recognition) { alert("Reconnaissance vocale non disponible dans ce navigateur."); return; }
    try {
      recognition.start();
      voiceBtn.innerHTML = '<i class="fas fa-microphone-slash"></i>';
      recognition.onend = ()=> voiceBtn.innerHTML = '<i class="fas fa-microphone"></i>';
    } catch(e) { console.warn(e); }
  });

  /* =======================
     Speech synthesis util
     ======================= */
  function speakText(text) {
    if (!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR';
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }

  /* =======================
     Theme
     ======================= */
  themeBtn.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    themeBtn.innerHTML = document.body.classList.contains('dark-mode') ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
  });

  /* =======================
     XP & progression
     ======================= */
  function updateXPAndProfile() {
    user.xp = xp;
    saveProfile(user);
    xpDisplay.textContent = `XP: ${xp}`;
    updateProgressUI();
  }
  function updateProgressUI() {
    const levelNumber = Math.floor(xp / 100) + 1;
    document.getElementById('level-progress').textContent = `Niveau: ${levelNumber}`;
    const pct = Math.min(100, (xp % 100));
    document.getElementById('xp-bar').style.width = `${pct}%`;
  }

  /* =======================
     Notifications améliorées
     ======================= */
  function showNotification(text, isError = false) {
    // Supprimer les notifications existantes
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(notif => notif.remove());
    
    const notification = document.createElement('div');
    notification.className = `notification ${isError ? 'error' : ''}`;
    notification.innerHTML = `<i class="fas ${isError ? 'fa-exclamation-circle' : 'fa-check-circle'}"></i> ${text}`;
    
    document.body.appendChild(notification);
    
    // Auto-suppression après 3 secondes
    setTimeout(() => {
      if (notification.parentNode) {
        notification.style.opacity = '0';
        notification.style.transform = 'translateY(20px)';
        setTimeout(() => notification.remove(), 300);
      }
    }, 3000);
  }

  /* =======================
     Utilitaires & initialisation
     ======================= */
  function renderLeaderboard() { renderLeaderboard; } // place-holder (déjà rendu plus haut)
  function updateLeaderboardUI() { renderLeaderboard(); }

  // initial show
  showQuestion();

  // key bindings
  document.addEventListener('keydown', (e) => {
    if (e.key === 'n') goNext();
    if (e.key === 'r') restartQuiz();
    if (e.key >= '1' && e.key <= '4') {
      const index = parseInt(e.key) - 1;
      const buttons = Array.from(document.querySelectorAll('.answer'));
      if (buttons[index] && !buttons[index].classList.contains('correct') && !buttons[index].classList.contains('wrong')) {
        selectAnswer(index);
      }
    }
  });

  // resize confetti canvas
  window.addEventListener('resize', () => {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  });

});