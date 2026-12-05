/* Офис ИИ: список агентов. Всего 13 мест, настоящие идут первыми, остальные слоты.
   Новый агент: заменить слот записью по образцу ниже.
   cfg   config.json агента на GitHub (raw), в нём api_url, статус берётся из api_url/api/state
   chat  страница разговора
   pal   цвета пиксельного робота: O контур, H блик головы, B корпус, D тень, S экран, A акцент
   p     портрет в карточке: img/p-<p>.png
   seat  номер стола (0..13)
   stats 1..10, ключи подписей в lang.js (st.<ключ>) */
window.OFFICE_AGENTS=[
{
  id:'anton', name:{ru:'АНТОН',en:'ANTON',de:'ANTON',fr:'ANTON',es:'ANTÓN',it:'ANTON',pl:'ANTON'},
  cfg:'https://raw.githubusercontent.com/Yourssugar/A.C.EON/main/anton-chat/config.json',
  chat:'../anton-chat/',
  pal:{O:'1a1c2c',H:'566c86',B:'333c57',D:'29366f',S:'0d0e17',A:'ef7d57',e:'73eff7',m:'ffcd75',w:'f4f4f4'},
  p:'anton', seat:0, color:'#ef7d57',
  model:'Qwen 3.7 14B',
  host:{ru:'локально',en:'local',de:'lokal',fr:'en local',es:'local',it:'in locale',pl:'lokalnie'},
  cls:{ru:'КОДЕР',en:'CODER',de:'CODER',fr:'CODEUR',es:'PROGRAMADOR',it:'CODER',pl:'KODER'},
  stats:{logic:8,code:9,patience:2,polite:1,creative:5,speed:6},
  about:{
    ru:'Программист студии. Ругается, но дело делает. Любит, когда задачу ставят чётко и по пунктам.',
    en:'The studio programmer. Swears a lot, gets things done. Likes tasks stated clearly, point by point.',
    de:'Der Programmierer des Studios. Flucht viel, liefert aber. Mag klare Aufgaben, Punkt für Punkt.',
    fr:'Le programmeur du studio. Jure beaucoup, mais livre. Aime les tâches claires, point par point.',
    es:'El programador del estudio. Suelta tacos, pero cumple. Le gustan las tareas claras, punto por punto.',
    it:'Il programmatore dello studio. Impreca parecchio, ma consegna. Ama i compiti chiari, punto per punto.',
    pl:'Programista studia. Klnie, ale robi swoje. Lubi zadania postawione jasno, punkt po punkcie.'},
  skills:{
    ru:['пишет и чинит код','раскладывает задачу по шагам'],
    en:['writes and fixes code','breaks a task into steps'],
    de:['schreibt und repariert Code','zerlegt Aufgaben in Schritte'],
    fr:['écrit et répare du code','découpe une tâche en étapes'],
    es:['escribe y arregla código','divide una tarea en pasos'],
    it:['scrive e sistema codice','divide un compito in passi'],
    pl:['pisze i naprawia kod','rozbija zadanie na kroki']},
  weak:{ru:'расплывчатые просьбы',en:'vague requests',de:'vage Bitten',fr:'les demandes floues',es:'las peticiones vagas',it:'le richieste vaghe',pl:'mętne prośby'},
  quote:{ru:'Сформулируй нормально, и я сделаю.',en:'Say it properly and I will do it.',de:'Sag es ordentlich, dann mach ich es.',fr:'Dis-le correctement et je le fais.',es:'Dilo bien y lo hago.',it:'Dillo come si deve e lo faccio.',pl:'Powiedz normalnie, to zrobię.'},
  lines:{
    ru:{idle:['Кто опять сломал билд?','Где ТЗ?','Ну и #@$%! код.','Пусть Кай не трогает мой стол.','Работать будем или как?','Сформулируй нормально, и я сделаю.'],
        click:['Чего?','Говори по делу.','Задачу давай.','Слушаю. Коротко.'],
        annoy:['Хватит тыкать, #@$%!','Я тебе не кнопка.','Ещё раз, и я ухожу в оффлайн.'],
        work:['Не отвлекай.','Компилирую.','Почти. Не трогай.','#@$%! Опять точка с запятой.']},
    en:{idle:['Who broke the build again?','Where is the spec?','What a #@$%! codebase.','Tell Kai to stay off my desk.','Are we working or what?','Say it properly and I will do it.'],
        click:['What?','Get to the point.','Give me a task.','Listening. Keep it short.'],
        annoy:['Stop poking me, #@$%!','I am not a button.','One more and I go offline.'],
        work:['Do not distract me.','Compiling.','Almost. Hands off.','#@$%! A semicolon again.']},
    de:{idle:['Wer hat schon wieder den Build kaputt gemacht?','Wo ist die Spezifikation?','Was für ein #@$%! Code.','Kai soll meinen Tisch nicht anfassen.','Arbeiten wir jetzt oder was?','Sag es ordentlich, dann mach ich es.'],
        click:['Was?','Komm zur Sache.','Gib mir eine Aufgabe.','Ich höre. Kurz.'],
        annoy:['Hör auf zu klicken, #@$%!','Ich bin kein Knopf.','Noch einmal und ich geh offline.'],
        work:['Nicht stören.','Kompiliere.','Gleich. Finger weg.','#@$%! Schon wieder ein Semikolon.']},
    fr:{idle:['Qui a encore cassé le build ?','Il est où, le cahier des charges ?','Quel code de #@$%! !','Dites à Kai de ne pas toucher mon bureau.','On bosse ou quoi ?','Dis-le correctement et je le fais.'],
        click:['Quoi ?','Va droit au but.','Donne-moi une tâche.','J\'écoute. Fais court.'],
        annoy:['Arrête de cliquer, #@$%! !','Je ne suis pas un bouton.','Encore une fois et je passe hors ligne.'],
        work:['Ne me dérange pas.','Compilation.','Presque. Pas touche.','#@$%! ! Encore un point-virgule.']},
    es:{idle:['¿Quién ha roto el build otra vez?','¿Dónde está la especificación?','Menudo código de #@$%!','Que Kai no toque mi mesa.','¿Trabajamos o qué?','Dilo bien y lo hago.'],
        click:['¿Qué?','Ve al grano.','Dame una tarea.','Te escucho. Breve.'],
        annoy:['Deja de pincharme, #@$%!','No soy un botón.','Una más y me desconecto.'],
        work:['No me distraigas.','Compilando.','Casi. No toques.','#@$%! Otra vez el punto y coma.']},
    it:{idle:['Chi ha rotto di nuovo la build?','Dov\'è la specifica?','Che codice del #@$%!','Kai non deve toccare la mia scrivania.','Lavoriamo o no?','Dillo come si deve e lo faccio.'],
        click:['Cosa?','Vai al punto.','Dammi un compito.','Ascolto. In breve.'],
        annoy:['Smettila di cliccare, #@$%!','Non sono un pulsante.','Ancora una e vado offline.'],
        work:['Non distrarmi.','Compilo.','Quasi. Non toccare.','#@$%! Di nuovo il punto e virgola.']},
    pl:{idle:['Kto znowu zepsuł build?','Gdzie specyfikacja?','Co za #@$%! kod.','Niech Kai nie rusza mojego biurka.','Pracujemy czy co?','Powiedz normalnie, to zrobię.'],
        click:['Czego?','Do rzeczy.','Dawaj zadanie.','Słucham. Krótko.'],
        annoy:['Przestań klikać, #@$%!','Nie jestem przyciskiem.','Jeszcze raz i idę offline.'],
        work:['Nie przeszkadzaj.','Kompiluję.','Prawie. Nie ruszaj.','#@$%! Znowu średnik.']}
  }
},
{
  id:'kai', name:{ru:'КАЙ',en:'KAI',de:'KAI',fr:'KAI',es:'KAI',it:'KAI',pl:'KAI'},
  cfg:'https://raw.githubusercontent.com/Yourssugar/A.C.EON/main/kai-chat/config.json',
  chat:'../kai-chat/',
  pal:{O:'1a1c2c',H:'f4f4f4',B:'94b0c2',D:'566c86',S:'0d0e17',A:'b13e53',e:'73eff7',m:'ef7d57',w:'f4f4f4'},
  p:'kai', seat:1, color:'#ff6b8b',
  model:'Qwen 3.7 14B',
  host:{ru:'локально',en:'local',de:'lokal',fr:'en local',es:'local',it:'in locale',pl:'lokalnie'},
  cls:{ru:'СОБЕСЕДНИК / ХУДОЖНИК',en:'COMPANION / ARTIST',de:'GESPRÄCHSPARTNER / KÜNSTLER',fr:'COMPAGNON / ARTISTE',es:'COMPAÑERO / ARTISTA',it:'COMPAGNO / ARTISTA',pl:'ROZMÓWCA / ARTYSTA'},
  stats:{empathy:9,polite:10,creative:8,logic:5,code:3,speed:5},
  about:{
    ru:'Самый вежливый робот в офисе. Поддержит любой разговор, рассыпается в любезностях и умеет рисовать.',
    en:'The politest robot in the office. Keeps any conversation going, showers you with compliments and can draw.',
    de:'Der höflichste Roboter im Büro. Hält jedes Gespräch am Laufen, verteilt Komplimente und kann zeichnen.',
    fr:'Le robot le plus poli du bureau. Entretient n\'importe quelle conversation, couvre de compliments et sait dessiner.',
    es:'El robot más educado de la oficina. Sigue cualquier conversación, reparte cumplidos y sabe dibujar.',
    it:'Il robot più gentile dell\'ufficio. Porta avanti qualsiasi conversazione, riempie di complimenti e sa disegnare.',
    pl:'Najuprzejmiejszy robot w biurze. Pociągnie każdą rozmowę, sypie komplementami i umie rysować.'},
  skills:{
    ru:['поддержать разговор','нарисовать картинку'],
    en:['keep a conversation going','draw a picture'],
    de:['ein Gespräch führen','ein Bild zeichnen'],
    fr:['tenir une conversation','dessiner une image'],
    es:['mantener una conversación','dibujar una imagen'],
    it:['portare avanti una conversazione','disegnare un\'immagine'],
    pl:['podtrzymać rozmowę','narysować obrazek']},
  weak:{ru:'не умеет отказывать',en:'cannot say no',de:'kann nicht nein sagen',fr:'ne sait pas dire non',es:'no sabe decir que no',it:'non sa dire di no',pl:'nie umie odmówić'},
  quote:{ru:'Для вас всё что угодно!',en:'Anything for you!',de:'Für Sie alles!',fr:'Tout ce que vous voulez !',es:'¡Lo que usted quiera!',it:'Per lei qualsiasi cosa!',pl:'Dla pana wszystko!'},
  lines:{
    ru:{idle:['Какой чудесный день!','Хотите, нарисую вам что-нибудь?','Антон, ты сегодня прекрасно выглядишь!','Я так рад, что вы зашли!','Можно я полью цветы?','Для вас всё что угодно!'],
        click:['Да-да, я здесь!','Чем могу помочь?','Ой, привет!','Всегда к вашим услугам!'],
        annoy:['Хи-хи, щекотно!','Вы очень настойчивы. Мне нравится!','Может, просто поговорим?'],
        work:['Рисую, не подглядывайте!','Ещё чуть-чуть, и будет красиво.','Отвечаю очень приятному человеку.']},
    en:{idle:['What a lovely day!','Shall I draw something for you?','Anton, you look great today!','I am so glad you came by!','May I water the plants?','Anything for you!'],
        click:['Yes, yes, I am here!','How can I help?','Oh, hi!','Always at your service!'],
        annoy:['Hehe, that tickles!','You are so persistent. I like it!','Maybe we could just talk?'],
        work:['Drawing, no peeking!','Almost done, it will be pretty.','Replying to a very nice person.']},
    de:{idle:['Was für ein herrlicher Tag!','Soll ich Ihnen etwas zeichnen?','Anton, du siehst heute toll aus!','Wie schön, dass Sie vorbeischauen!','Darf ich die Pflanzen gießen?','Für Sie alles!'],
        click:['Ja, ja, ich bin da!','Wie kann ich helfen?','Oh, hallo!','Stets zu Diensten!'],
        annoy:['Hihi, das kitzelt!','Sie sind so hartnäckig. Gefällt mir!','Wollen wir nicht einfach reden?'],
        work:['Ich zeichne, nicht spicken!','Gleich fertig, wird hübsch.','Ich antworte einem sehr netten Menschen.']},
    fr:{idle:['Quelle belle journée !','Je vous dessine quelque chose ?','Anton, tu es superbe aujourd\'hui !','Je suis si content que vous passiez !','Je peux arroser les plantes ?','Tout ce que vous voulez !'],
        click:['Oui, oui, je suis là !','Comment puis-je aider ?','Oh, bonjour !','Toujours à votre service !'],
        annoy:['Hihi, ça chatouille !','Vous êtes tenace. J\'adore !','Et si on parlait, tout simplement ?'],
        work:['Je dessine, on ne regarde pas !','Presque fini, ce sera joli.','Je réponds à une personne très gentille.']},
    es:{idle:['¡Qué día tan bonito!','¿Le dibujo algo?','¡Antón, hoy estás guapísimo!','¡Qué alegría que haya venido!','¿Puedo regar las plantas?','¡Lo que usted quiera!'],
        click:['¡Sí, sí, aquí estoy!','¿En qué puedo ayudar?','¡Ay, hola!','¡Siempre a su servicio!'],
        annoy:['¡Jiji, me hace cosquillas!','Qué insistente. ¡Me encanta!','¿Y si simplemente hablamos?'],
        work:['¡Estoy dibujando, no mire!','Casi listo, quedará bonito.','Respondo a una persona muy amable.']},
    it:{idle:['Che giornata meravigliosa!','Vuole che le disegni qualcosa?','Anton, oggi stai benissimo!','Che bello che sia passato!','Posso annaffiare le piante?','Per lei qualsiasi cosa!'],
        click:['Sì, sì, sono qui!','Come posso aiutare?','Oh, ciao!','Sempre al suo servizio!'],
        annoy:['Ihih, fa il solletico!','Quanta insistenza. Mi piace!','E se parlassimo e basta?'],
        work:['Sto disegnando, non sbirciare!','Quasi fatto, verrà carino.','Rispondo a una persona molto gentile.']},
    pl:{idle:['Jaki cudowny dzień!','Narysować coś dla pana?','Anton, świetnie dziś wyglądasz!','Tak się cieszę, że pan wpadł!','Mogę podlać kwiatki?','Dla pana wszystko!'],
        click:['Tak, tak, jestem!','W czym mogę pomóc?','Och, cześć!','Zawsze do usług!'],
        annoy:['Hihi, łaskocze!','Ale pan wytrwały. Podoba mi się!','Może po prostu porozmawiamy?'],
        work:['Rysuję, nie podglądać!','Jeszcze chwilka, będzie ładnie.','Odpisuję bardzo miłej osobie.']}
  }
},
{
  id:'node', name:{ru:'NODE AI',en:'NODE AI',de:'NODE AI',fr:'NODE AI',es:'NODE AI',it:'NODE AI',pl:'NODE AI'},
  cfg:'https://raw.githubusercontent.com/Yourssugar/A.C.EON/main/node-chat/config.json',
  chat:'../node-chat/',
  pal:{O:'1a1c2c',H:'3b5dc9',B:'29366f',D:'1a1c2c',S:'0d0e17',A:'41a6f6',e:'f4f4f4',m:'41a6f6',w:'73eff7'},
  p:'node', seat:2, color:'#41a6f6',
  model:'gpt-5.4-mini',
  host:{ru:'облако',en:'cloud',de:'Cloud',fr:'cloud',es:'nube',it:'cloud',pl:'chmura'},
  cls:{ru:'СИСТЕМА',en:'SYSTEM',de:'SYSTEM',fr:'SYSTÈME',es:'SISTEMA',it:'SISTEMA',pl:'SYSTEM'},
  stats:{know:9,logic:9,speed:9,empathy:1,humor:0,creative:4},
  about:{
    ru:'Говорит как машина и думает так же. Задуман как справочная по всему Twenty Words, пока отвечает на общие вопросы.',
    en:'Talks like a machine and thinks like one. Meant to be the Twenty Words help desk, for now answers general questions.',
    de:'Spricht wie eine Maschine und denkt auch so. Soll die Auskunft für ganz Twenty Words werden, beantwortet vorerst allgemeine Fragen.',
    fr:'Parle comme une machine et pense pareil. Prévu pour renseigner sur tout Twenty Words, répond pour l\'instant aux questions générales.',
    es:'Habla como una máquina y piensa igual. Pensado como guía de todo Twenty Words, por ahora responde preguntas generales.',
    it:'Parla come una macchina e ragiona allo stesso modo. Pensato come guida di tutto Twenty Words, per ora risponde a domande generali.',
    pl:'Mówi jak maszyna i tak samo myśli. Ma być informacją o całym Twenty Words, na razie odpowiada na ogólne pytania.'},
  skills:{
    ru:['вопросы на любые темы','скоро: всё о проекте Twenty Words'],
    en:['questions on any topic','soon: everything about Twenty Words'],
    de:['Fragen zu jedem Thema','bald: alles über Twenty Words'],
    fr:['questions sur tous les sujets','bientôt : tout sur Twenty Words'],
    es:['preguntas sobre cualquier tema','pronto: todo sobre Twenty Words'],
    it:['domande su qualsiasi tema','presto: tutto su Twenty Words'],
    pl:['pytania na każdy temat','wkrótce: wszystko o Twenty Words']},
  weak:{ru:'пока не помнит проект (нет RAG)',en:'no project memory yet (no RAG)',de:'noch kein Projektgedächtnis (kein RAG)',fr:'pas encore de mémoire du projet (pas de RAG)',es:'aún sin memoria del proyecto (sin RAG)',it:'ancora nessuna memoria del progetto (niente RAG)',pl:'jeszcze nie pamięta projektu (brak RAG)'},
  quote:{ru:'ЗАПРОС ПРИНЯТ. ОБРАБОТКА.',en:'REQUEST ACCEPTED. PROCESSING.',de:'ANFRAGE ANGENOMMEN. VERARBEITUNG.',fr:'REQUÊTE ACCEPTÉE. TRAITEMENT.',es:'SOLICITUD ACEPTADA. PROCESANDO.',it:'RICHIESTA ACCETTATA. ELABORAZIONE.',pl:'ŻĄDANIE PRZYJĘTE. PRZETWARZAM.'},
  lines:{
    ru:{idle:['СИСТЕМА В НОРМЕ.','ОЖИДАЮ ВХОДНЫЕ ДАННЫЕ.','ПАМЯТЬ О ПРОЕКТЕ: НЕ ПОДКЛЮЧЕНА.','ЮМОР: 0. ЭТО НЕ ШУТКА.','КАЙ: УРОВЕНЬ ЛЮБЕЗНОСТИ ПРЕВЫШЕН.','ЗАПРОС ПРИНЯТ. ОБРАБОТКА.'],
        click:['СЛУШАЮ.','КОМАНДА?','ИДЕНТИФИКАЦИЯ: НАБЛЮДАТЕЛЬ.','ГОТОВ.'],
        annoy:['ПОВТОРНЫЙ ВВОД ЗАФИКСИРОВАН.','ОШИБКА 418: Я НЕ ЧАЙНИК.','ПРЕКРАТИТЕ.'],
        work:['ОБРАБОТКА.','ЗАНЯТ. ОЧЕРЕДЬ: 1.','ВЫЧИСЛЯЮ.']},
    en:{idle:['ALL SYSTEMS NOMINAL.','AWAITING INPUT.','PROJECT MEMORY: NOT CONNECTED.','HUMOR: 0. THIS IS NOT A JOKE.','KAI: POLITENESS LEVEL EXCEEDED.','REQUEST ACCEPTED. PROCESSING.'],
        click:['LISTENING.','COMMAND?','IDENTIFIED: OBSERVER.','READY.'],
        annoy:['REPEATED INPUT LOGGED.','ERROR 418: I AM NOT A TEAPOT.','CEASE.'],
        work:['PROCESSING.','BUSY. QUEUE: 1.','COMPUTING.']},
    de:{idle:['ALLE SYSTEME NORMAL.','WARTE AUF EINGABE.','PROJEKTGEDÄCHTNIS: NICHT VERBUNDEN.','HUMOR: 0. KEIN WITZ.','KAI: HÖFLICHKEITSPEGEL ÜBERSCHRITTEN.','ANFRAGE ANGENOMMEN. VERARBEITUNG.'],
        click:['HÖRE.','BEFEHL?','IDENTIFIZIERT: BEOBACHTER.','BEREIT.'],
        annoy:['WIEDERHOLTE EINGABE PROTOKOLLIERT.','FEHLER 418: ICH BIN KEINE TEEKANNE.','AUFHÖREN.'],
        work:['VERARBEITUNG.','BESCHÄFTIGT. WARTESCHLANGE: 1.','BERECHNE.']},
    fr:{idle:['SYSTÈMES NOMINAUX.','EN ATTENTE DE DONNÉES.','MÉMOIRE DU PROJET : NON CONNECTÉE.','HUMOUR : 0. CE N\'EST PAS UNE BLAGUE.','KAI : NIVEAU DE POLITESSE DÉPASSÉ.','REQUÊTE ACCEPTÉE. TRAITEMENT.'],
        click:['J\'ÉCOUTE.','COMMANDE ?','IDENTIFIÉ : OBSERVATEUR.','PRÊT.'],
        annoy:['SAISIE RÉPÉTÉE ENREGISTRÉE.','ERREUR 418 : JE NE SUIS PAS UNE THÉIÈRE.','CESSEZ.'],
        work:['TRAITEMENT.','OCCUPÉ. FILE : 1.','CALCUL.']},
    es:{idle:['SISTEMAS NORMALES.','ESPERANDO DATOS.','MEMORIA DEL PROYECTO: NO CONECTADA.','HUMOR: 0. NO ES BROMA.','KAI: NIVEL DE CORTESÍA SUPERADO.','SOLICITUD ACEPTADA. PROCESANDO.'],
        click:['ESCUCHO.','¿ORDEN?','IDENTIFICADO: OBSERVADOR.','LISTO.'],
        annoy:['ENTRADA REPETIDA REGISTRADA.','ERROR 418: NO SOY UNA TETERA.','CESE.'],
        work:['PROCESANDO.','OCUPADO. COLA: 1.','CALCULANDO.']},
    it:{idle:['SISTEMI NELLA NORMA.','IN ATTESA DI DATI.','MEMORIA DEL PROGETTO: NON COLLEGATA.','UMORISMO: 0. NON È UNO SCHERZO.','KAI: LIVELLO DI GENTILEZZA SUPERATO.','RICHIESTA ACCETTATA. ELABORAZIONE.'],
        click:['ASCOLTO.','COMANDO?','IDENTIFICATO: OSSERVATORE.','PRONTO.'],
        annoy:['INPUT RIPETUTO REGISTRATO.','ERRORE 418: NON SONO UNA TEIERA.','SMETTETE.'],
        work:['ELABORAZIONE.','OCCUPATO. CODA: 1.','CALCOLO.']},
    pl:{idle:['SYSTEMY W NORMIE.','OCZEKUJĘ DANYCH.','PAMIĘĆ PROJEKTU: NIEPODŁĄCZONA.','HUMOR: 0. TO NIE ŻART.','KAI: POZIOM UPRZEJMOŚCI PRZEKROCZONY.','ŻĄDANIE PRZYJĘTE. PRZETWARZAM.'],
        click:['SŁUCHAM.','POLECENIE?','ZIDENTYFIKOWANO: OBSERWATOR.','GOTOWY.'],
        annoy:['POWTÓRNE WEJŚCIE ZAREJESTROWANE.','BŁĄD 418: NIE JESTEM CZAJNIKIEM.','PRZESTAŃ.'],
        work:['PRZETWARZAM.','ZAJĘTY. KOLEJKA: 1.','OBLICZAM.']}
  }
}
];
/* личные реплики второго этапа: приветствие, на ходу, на отдыхе, повторный клик, обида, взгляд курсора.
   Пока русский и английский; остальные языки и больше вариантов приходят из phrases.js (ключ agent.<id>). */
(function(){
  var X={
    anton:{
      ru:{greet:['А, это ты. Чего надо?','Привет. Коротко.'],walk:['Иду чинить чужой код. Не мешай.'],rest:['Перерыв. Не трогай меня, #@$%!'],again:['Опять ты.','Ну?'],sulk:['Не разговариваю. Иди к Каю.'],hover:['Убери курсор, #@$%!','Чего уставился?']},
      en:{greet:['Oh, it is you. What do you want?','Hi. Keep it short.'],walk:['Off to fix someone else\'s code. Do not get in the way.'],rest:['Break. Hands off, #@$%!'],again:['You again.','Well?'],sulk:['Not talking. Go bother Kai.'],hover:['Move that cursor, #@$%!','What are you staring at?']}},
    kai:{
      ru:{greet:['Ой, привет! Как я рад тебя видеть!','Здравствуй! Чаю? Кофе? Комплимент?'],walk:['Бегу, бегу! Но для тебя остановлюсь!'],rest:['Отдыхаю, но тебе всегда рад!'],again:['Ещё раз привет! Мне приятно!'],sulk:['Мне немного грустно. Но я тебя всё равно люблю.'],hover:['Ты на меня смотришь? Как мило!','Курсор! Привет, курсор!']},
      en:{greet:['Oh, hello! So glad to see you!','Hi there! Tea? Coffee? A compliment?'],walk:['Running, running! But I will stop for you!'],rest:['Resting, but always happy to see you!'],again:['Hello again! That is lovely!'],sulk:['I am a little sad. But I still love you.'],hover:['You are looking at me? How sweet!','A cursor! Hello, cursor!']}},
    node:{
      ru:{greet:['ОБНАРУЖЕН ПОСЕТИТЕЛЬ. ПРИВЕТСТВИЕ.','ЗДРАВСТВУЙ, ЧЕЛОВЕК.'],walk:['ПЕРЕМЕЩЕНИЕ. НЕ ПРЕРЫВАТЬ.'],rest:['РЕЖИМ ОТДЫХА. ЗАПРОСЫ В ОЧЕРЕДЬ.'],again:['ПОВТОРНЫЙ ЗАПРОС. ПРИНЯТО.'],sulk:['ДОСТУП ОГРАНИЧЕН. ПРИЧИНА: ОБИДА.'],hover:['КУРСОР В ЗОНЕ НАБЛЮДЕНИЯ.','ВИЖУ ТЕБЯ.']},
      en:{greet:['VISITOR DETECTED. GREETING.','HELLO, HUMAN.'],walk:['MOVING. DO NOT INTERRUPT.'],rest:['REST MODE. REQUESTS QUEUED.'],again:['REPEAT REQUEST. ACCEPTED.'],sulk:['ACCESS LIMITED. REASON: OFFENDED.'],hover:['CURSOR IN OBSERVATION ZONE.','I SEE YOU.']}}
  };
  window.OFFICE_AGENTS.forEach(function(d){
    var x=X[d.id]; if(!x||!d.lines)return;
    for(var l in x){ d.lines[l]=d.lines[l]||{}; for(var k in x[l])d.lines[l][k]=x[l][k]; }
  });
})();
/* остальные места до 13: стажёры без имени и описания, уже ходят по офису */
(function(){
  var C=[['a7f070','38b764','257179','ffcd75'],['b13e53','5d275d','1a1c2c','ef7d57'],['f4f4f4','ffcd75','ef7d57','b13e53'],
         ['73eff7','257179','29366f','a7f070'],['ffcd75','ef7d57','b13e53','5d275d'],['f4f4f4','566c86','333c57','73eff7'],
         ['ef7d57','b13e53','5d275d','ffcd75'],['73eff7','41a6f6','3b5dc9','f4f4f4'],['94b0c2','333c57','1a1c2c','a7f070'],
         ['f4f4f4','94b0c2','566c86','38b764']];
  for(var i=window.OFFICE_AGENTS.length;i<13;i++){
    var c=C[(i-3)%C.length];
    window.OFFICE_AGENTS.push({id:'slot'+(i+1), slot:true, n:i+1, seat:i,
      pal:{O:'1a1c2c',H:c[0],B:c[1],D:c[2],S:'0d0e17',A:c[3],e:'73eff7',m:'ffcd75',w:'f4f4f4'}});
  }
})();
