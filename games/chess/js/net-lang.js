/* Twenty Words CHESS: тексты игры по сети. Остальные тексты в lang.js. */
(function(){
'use strict';
I18n.add('en',{
  'menu.friend':'WITH PEOPLE',
  'lvl.pin':'BY PIN','sub.pin':'INVITE A FRIEND','desc.pin':'You get a 6-digit PIN, your friend types it in on any device. You choose the clock and the side.',
  'lvl.online':'ONLINE','sub.online':'ANYONE WHO IS WAITING','desc.online':'We look for a player for one minute, 10 minutes each on the clock. If nobody shows up, you play the Adaptive bot.',
  'pin.title':'GAME BY PIN','pin.invite':'INVITE A FRIEND','pin.create':'GET A PIN','pin.have':'GOT A PIN?','pin.join':'JOIN',
  'pin.tell':'TELL YOUR FRIEND THIS PIN','pin.wait':'WAITING FOR YOUR FRIEND. KEEP THIS PAGE OPEN.','pin.copy':'COPY LINK','pin.copied':'LINK COPIED','pin.cancel':'CANCEL',
  'find.title':'LOOKING FOR A PLAYER','find.text':'10 minutes each. If nobody shows up within a minute, you play the bot.','find.bot':'PLAY THE BOT','find.again':'FIND A PLAYER',
  'net.opp':'OPPONENT','net.guest':'GUEST {n}','net.here':'CONNECTED','net.gone':'NOT CONNECTED',
  'net.oppTurn':'OPPONENT TO MOVE','net.away':'OPPONENT LOST CONNECTION','net.link':'NO CONNECTION, RETRYING...','net.noBot':'NOBODY SHOWED UP, YOU PLAY THE BOT',
  'net.drawOffer':'OPPONENT OFFERS A DRAW','net.draw':'OFFER DRAW','net.drawSent':'DRAW OFFERED','net.drawTake':'ACCEPT DRAW','net.claim':'CLAIM WIN',
  'net.again':'REMATCH','net.againSent':'WAITING FOR REPLY','net.againTake':'ACCEPT REMATCH','net.left':'OPPONENT LEFT','net.cap':'OPPONENT CAPTURED',
  'res.netLose':'OPPONENT WINS.','res.abort':'GAME CANCELLED.','rep.abort':'CANCELLED',
  'reason.agreed':'DRAW AGREED','reason.left':'OPPONENT LEFT','reason.aborted':'NOT ENOUGH MOVES, NO RESULT','reason.lost':'THE SERVER CLOSED THE GAME',
  'err.offline':'The server did not respond. Try again.','err.bad_pin':'No game with this PIN. Check the digits or ask for a new one.','err.too_many_attempts':'Too many attempts. Try again in a few minutes.','err.chess_busy':'Too many games right now. Try again later.'
});
I18n.add('ru',{
  'menu.friend':'С ЛЮДЬМИ',
  'lvl.pin':'ПО PIN-КОДУ','sub.pin':'ПОЗВАТЬ ДРУГА','desc.pin':'Вы получаете PIN из 6 цифр, друг вводит его на любом устройстве. Часы и цвет выбираете вы.',
  'lvl.online':'ОНЛАЙН','sub.online':'С ТЕМ, КТО ЖДЁТ','desc.online':'Минуту ищем соперника, на партию по 10 минут каждому. Если никого нет, играете с ботом из адаптивного режима.',
  'pin.title':'ИГРА ПО PIN-КОДУ','pin.invite':'ПОЗВАТЬ ДРУГА','pin.create':'ПОЛУЧИТЬ PIN','pin.have':'ЕСТЬ PIN?','pin.join':'ВОЙТИ',
  'pin.tell':'СКАЖИТЕ ДРУГУ ЭТОТ PIN','pin.wait':'ЖДЁМ ДРУГА. НЕ ЗАКРЫВАЙТЕ СТРАНИЦУ.','pin.copy':'СКОПИРОВАТЬ ССЫЛКУ','pin.copied':'ССЫЛКА СКОПИРОВАНА','pin.cancel':'ОТМЕНА',
  'find.title':'ИЩЕМ СОПЕРНИКА','find.text':'По 10 минут каждому. Если за минуту никто не найдётся, сыграете с ботом.','find.bot':'ИГРАТЬ С БОТОМ','find.again':'НАЙТИ СОПЕРНИКА',
  'net.opp':'СОПЕРНИК','net.guest':'ГОСТЬ {n}','net.here':'НА СВЯЗИ','net.gone':'НЕТ СВЯЗИ',
  'net.oppTurn':'ХОДИТ СОПЕРНИК','net.away':'СОПЕРНИК ПОТЕРЯЛ СВЯЗЬ','net.link':'НЕТ СВЯЗИ, ПОДКЛЮЧАЮСЬ...','net.noBot':'НИКТО НЕ НАШЁЛСЯ, ИГРАЕТ БОТ',
  'net.drawOffer':'СОПЕРНИК ПРЕДЛАГАЕТ НИЧЬЮ','net.draw':'НИЧЬЯ','net.drawSent':'ПРЕДЛОЖЕНО','net.drawTake':'ПРИНЯТЬ НИЧЬЮ','net.claim':'ЗАБРАТЬ ПОБЕДУ',
  'net.again':'РЕВАНШ','net.againSent':'ЖДЁМ ОТВЕТА','net.againTake':'ПРИНЯТЬ РЕВАНШ','net.left':'СОПЕРНИК УШЁЛ','net.cap':'ВЗЯЛ СОПЕРНИК',
  'res.netLose':'ПОБЕДИЛ СОПЕРНИК.','res.abort':'ПАРТИЯ ОТМЕНЕНА.','rep.abort':'ОТМЕНЕНА',
  'reason.agreed':'НИЧЬЯ ПО СОГЛАСИЮ','reason.left':'СОПЕРНИК УШЁЛ','reason.aborted':'ХОДОВ МАЛО, РЕЗУЛЬТАТА НЕТ','reason.lost':'СЕРВЕР ЗАКРЫЛ ПАРТИЮ',
  'err.offline':'Сервер не ответил. Попробуйте ещё раз.','err.bad_pin':'Партии с таким PIN нет. Проверьте цифры или попросите новый.','err.too_many_attempts':'Слишком много попыток. Повторите через несколько минут.','err.chess_busy':'Сейчас слишком много партий. Попробуйте позже.'
});
I18n.add('de',{
  'menu.friend':'MIT MENSCHEN',
  'lvl.pin':'PER PIN','sub.pin':'FREUND EINLADEN','desc.pin':'Du bekommst eine 6-stellige PIN, dein Freund gibt sie auf einem beliebigen Gerät ein. Uhr und Farbe wählst du.',
  'lvl.online':'ONLINE','sub.online':'WER GERADE WARTET','desc.online':'Wir suchen eine Minute lang einen Gegner, 10 Minuten Bedenkzeit pro Seite. Ist niemand da, spielst du gegen den Adaptiv-Bot.',
  'pin.title':'PARTIE PER PIN','pin.invite':'FREUND EINLADEN','pin.create':'PIN HOLEN','pin.have':'PIN ERHALTEN?','pin.join':'BEITRETEN',
  'pin.tell':'SAG DEINEM FREUND DIESE PIN','pin.wait':'WARTE AUF DEINEN FREUND. SEITE OFFEN LASSEN.','pin.copy':'LINK KOPIEREN','pin.copied':'LINK KOPIERT','pin.cancel':'ABBRECHEN',
  'find.title':'GEGNER WIRD GESUCHT','find.text':'10 Minuten pro Seite. Findet sich in einer Minute niemand, spielst du gegen den Bot.','find.bot':'GEGEN BOT SPIELEN','find.again':'GEGNER SUCHEN',
  'net.opp':'GEGNER','net.guest':'GAST {n}','net.here':'VERBUNDEN','net.gone':'GETRENNT',
  'net.oppTurn':'GEGNER IST AM ZUG','net.away':'GEGNER HAT KEINE VERBINDUNG','net.link':'KEINE VERBINDUNG, NEUER VERSUCH...','net.noBot':'NIEMAND GEFUNDEN, DER BOT SPIELT',
  'net.drawOffer':'GEGNER BIETET REMIS AN','net.draw':'REMIS','net.drawSent':'ANGEBOTEN','net.drawTake':'REMIS ANNEHMEN','net.claim':'SIEG NEHMEN',
  'net.again':'REVANCHE','net.againSent':'WARTE AUF ANTWORT','net.againTake':'REVANCHE ANNEHMEN','net.left':'GEGNER IST WEG','net.cap':'SCHLÄGE DES GEGNERS',
  'res.netLose':'GEGNER GEWINNT.','res.abort':'PARTIE ABGEBROCHEN.','rep.abort':'ABGEBROCHEN',
  'reason.agreed':'REMIS VEREINBART','reason.left':'GEGNER IST WEG','reason.aborted':'ZU WENIGE ZÜGE, KEIN ERGEBNIS','reason.lost':'DER SERVER HAT DIE PARTIE BEENDET',
  'err.offline':'Der Server hat nicht geantwortet. Bitte erneut versuchen.','err.bad_pin':'Keine Partie mit dieser PIN. Prüfe die Ziffern oder bitte um eine neue.','err.too_many_attempts':'Zu viele Versuche. Versuche es in ein paar Minuten erneut.','err.chess_busy':'Gerade laufen zu viele Partien. Versuche es später.'
});
I18n.add('fr',{
  'menu.friend':'AVEC DES JOUEURS',
  'lvl.pin':'PAR PIN','sub.pin':'INVITER UN AMI','desc.pin':'Vous recevez un PIN à 6 chiffres, votre ami le saisit sur n\'importe quel appareil. Vous choisissez la pendule et la couleur.',
  'lvl.online':'EN LIGNE','sub.online':'AVEC QUI ATTEND','desc.online':'On cherche un adversaire pendant une minute, 10 minutes chacun à la pendule. S\'il n\'y a personne, vous jouez contre le bot adaptatif.',
  'pin.title':'PARTIE PAR PIN','pin.invite':'INVITER UN AMI','pin.create':'OBTENIR UN PIN','pin.have':'VOUS AVEZ UN PIN ?','pin.join':'REJOINDRE',
  'pin.tell':'DONNEZ CE PIN À VOTRE AMI','pin.wait':'EN ATTENTE DE VOTRE AMI. GARDEZ LA PAGE OUVERTE.','pin.copy':'COPIER LE LIEN','pin.copied':'LIEN COPIÉ','pin.cancel':'ANNULER',
  'find.title':'RECHERCHE D\'ADVERSAIRE','find.text':'10 minutes chacun. Si personne ne se présente en une minute, vous jouez contre le bot.','find.bot':'JOUER LE BOT','find.again':'CHERCHER UN JOUEUR',
  'net.opp':'ADVERSAIRE','net.guest':'INVITÉ {n}','net.here':'CONNECTÉ','net.gone':'DÉCONNECTÉ',
  'net.oppTurn':'À L\'ADVERSAIRE DE JOUER','net.away':'L\'ADVERSAIRE EST DÉCONNECTÉ','net.link':'PAS DE CONNEXION, NOUVEL ESSAI...','net.noBot':'PERSONNE TROUVÉ, LE BOT JOUE',
  'net.drawOffer':'L\'ADVERSAIRE PROPOSE LA NULLE','net.draw':'NULLE','net.drawSent':'PROPOSÉE','net.drawTake':'ACCEPTER LA NULLE','net.claim':'PRENDRE LA VICTOIRE',
  'net.again':'REVANCHE','net.againSent':'EN ATTENTE','net.againTake':'ACCEPTER LA REVANCHE','net.left':'ADVERSAIRE PARTI','net.cap':'PRISES ADVERSES',
  'res.netLose':'L\'ADVERSAIRE GAGNE.','res.abort':'PARTIE ANNULÉE.','rep.abort':'ANNULÉE',
  'reason.agreed':'NULLE PAR ACCORD','reason.left':'ADVERSAIRE PARTI','reason.aborted':'TROP PEU DE COUPS, PAS DE RÉSULTAT','reason.lost':'LE SERVEUR A FERMÉ LA PARTIE',
  'err.offline':'Le serveur n\'a pas répondu. Réessayez.','err.bad_pin':'Aucune partie avec ce PIN. Vérifiez les chiffres ou demandez-en un nouveau.','err.too_many_attempts':'Trop de tentatives. Réessayez dans quelques minutes.','err.chess_busy':'Trop de parties en ce moment. Réessayez plus tard.'
});
I18n.add('es',{
  'menu.friend':'CON PERSONAS',
  'lvl.pin':'POR PIN','sub.pin':'INVITAR A UN AMIGO','desc.pin':'Recibes un PIN de 6 cifras y tu amigo lo escribe en cualquier dispositivo. El reloj y el color los eliges tú.',
  'lvl.online':'EN LÍNEA','sub.online':'CON QUIEN ESPERA','desc.online':'Buscamos rival durante un minuto, 10 minutos de reloj para cada uno. Si no hay nadie, juegas contra el bot adaptativo.',
  'pin.title':'PARTIDA POR PIN','pin.invite':'INVITAR A UN AMIGO','pin.create':'OBTENER PIN','pin.have':'¿TIENES UN PIN?','pin.join':'ENTRAR',
  'pin.tell':'DILE ESTE PIN A TU AMIGO','pin.wait':'ESPERANDO A TU AMIGO. NO CIERRES LA PÁGINA.','pin.copy':'COPIAR ENLACE','pin.copied':'ENLACE COPIADO','pin.cancel':'CANCELAR',
  'find.title':'BUSCANDO RIVAL','find.text':'10 minutos para cada uno. Si en un minuto no aparece nadie, juegas contra el bot.','find.bot':'JUGAR CON EL BOT','find.again':'BUSCAR RIVAL',
  'net.opp':'RIVAL','net.guest':'INVITADO {n}','net.here':'CONECTADO','net.gone':'SIN CONEXIÓN',
  'net.oppTurn':'JUEGA EL RIVAL','net.away':'EL RIVAL PERDIÓ LA CONEXIÓN','net.link':'SIN CONEXIÓN, REINTENTANDO...','net.noBot':'NO HAY NADIE, JUEGA EL BOT',
  'net.drawOffer':'EL RIVAL OFRECE TABLAS','net.draw':'TABLAS','net.drawSent':'OFRECIDAS','net.drawTake':'ACEPTAR TABLAS','net.claim':'RECLAMAR VICTORIA',
  'net.again':'REVANCHA','net.againSent':'ESPERANDO RESPUESTA','net.againTake':'ACEPTAR REVANCHA','net.left':'EL RIVAL SE FUE','net.cap':'CAPTURAS DEL RIVAL',
  'res.netLose':'GANA EL RIVAL.','res.abort':'PARTIDA CANCELADA.','rep.abort':'CANCELADA',
  'reason.agreed':'TABLAS DE ACUERDO','reason.left':'EL RIVAL SE FUE','reason.aborted':'POCAS JUGADAS, SIN RESULTADO','reason.lost':'EL SERVIDOR CERRÓ LA PARTIDA',
  'err.offline':'El servidor no respondió. Inténtalo de nuevo.','err.bad_pin':'No hay partida con ese PIN. Revisa las cifras o pide uno nuevo.','err.too_many_attempts':'Demasiados intentos. Prueba dentro de unos minutos.','err.chess_busy':'Hay demasiadas partidas ahora. Prueba más tarde.'
});
I18n.add('it',{
  'menu.friend':'CON PERSONE',
  'lvl.pin':'CON PIN','sub.pin':'INVITA UN AMICO','desc.pin':'Ricevi un PIN di 6 cifre, il tuo amico lo scrive su qualsiasi dispositivo. Orologio e colore li scegli tu.',
  'lvl.online':'ONLINE','sub.online':'CON CHI ASPETTA','desc.online':'Cerchiamo un avversario per un minuto, 10 minuti a testa. Se non c\'è nessuno, giochi contro il bot adattivo.',
  'pin.title':'PARTITA CON PIN','pin.invite':'INVITA UN AMICO','pin.create':'OTTIENI UN PIN','pin.have':'HAI UN PIN?','pin.join':'ENTRA',
  'pin.tell':'DAI QUESTO PIN AL TUO AMICO','pin.wait':'IN ATTESA DEL TUO AMICO. TIENI APERTA LA PAGINA.','pin.copy':'COPIA LINK','pin.copied':'LINK COPIATO','pin.cancel':'ANNULLA',
  'find.title':'RICERCA AVVERSARIO','find.text':'10 minuti a testa. Se entro un minuto non arriva nessuno, giochi contro il bot.','find.bot':'GIOCA COL BOT','find.again':'CERCA AVVERSARIO',
  'net.opp':'AVVERSARIO','net.guest':'OSPITE {n}','net.here':'CONNESSO','net.gone':'NON CONNESSO',
  'net.oppTurn':'MUOVE L\'AVVERSARIO','net.away':'L\'AVVERSARIO HA PERSO LA CONNESSIONE','net.link':'NESSUNA CONNESSIONE, RIPROVO...','net.noBot':'NON C\'È NESSUNO, GIOCA IL BOT',
  'net.drawOffer':'L\'AVVERSARIO OFFRE PATTA','net.draw':'PATTA','net.drawSent':'OFFERTA','net.drawTake':'ACCETTA PATTA','net.claim':'PRENDI LA VITTORIA',
  'net.again':'RIVINCITA','net.againSent':'IN ATTESA','net.againTake':'ACCETTA RIVINCITA','net.left':'AVVERSARIO USCITO','net.cap':'CATTURE AVVERSARIE',
  'res.netLose':'VINCE L\'AVVERSARIO.','res.abort':'PARTITA ANNULLATA.','rep.abort':'ANNULLATA',
  'reason.agreed':'PATTA D\'ACCORDO','reason.left':'AVVERSARIO USCITO','reason.aborted':'POCHE MOSSE, NESSUN RISULTATO','reason.lost':'IL SERVER HA CHIUSO LA PARTITA',
  'err.offline':'Il server non ha risposto. Riprova.','err.bad_pin':'Nessuna partita con questo PIN. Controlla le cifre o chiedine uno nuovo.','err.too_many_attempts':'Troppi tentativi. Riprova tra qualche minuto.','err.chess_busy':'Troppe partite in questo momento. Riprova più tardi.'
});
I18n.add('pl',{
  'menu.friend':'Z LUDŹMI',
  'lvl.pin':'PRZEZ PIN','sub.pin':'ZAPROŚ ZNAJOMEGO','desc.pin':'Dostajesz 6-cyfrowy PIN, znajomy wpisuje go na dowolnym urządzeniu. Zegar i kolor wybierasz ty.',
  'lvl.online':'ONLINE','sub.online':'Z KIMŚ, KTO CZEKA','desc.online':'Przez minutę szukamy przeciwnika, po 10 minut na zegarze. Jeśli nikogo nie ma, grasz z botem adaptacyjnym.',
  'pin.title':'GRA PRZEZ PIN','pin.invite':'ZAPROŚ ZNAJOMEGO','pin.create':'POBIERZ PIN','pin.have':'MASZ PIN?','pin.join':'DOŁĄCZ',
  'pin.tell':'PODAJ ZNAJOMEMU TEN PIN','pin.wait':'CZEKAMY NA ZNAJOMEGO. NIE ZAMYKAJ STRONY.','pin.copy':'KOPIUJ LINK','pin.copied':'LINK SKOPIOWANY','pin.cancel':'ANULUJ',
  'find.title':'SZUKAMY PRZECIWNIKA','find.text':'Po 10 minut dla każdego. Jeśli przez minutę nikt się nie znajdzie, zagrasz z botem.','find.bot':'GRAJ Z BOTEM','find.again':'ZNAJDŹ PRZECIWNIKA',
  'net.opp':'PRZECIWNIK','net.guest':'GOŚĆ {n}','net.here':'POŁĄCZONY','net.gone':'BRAK POŁĄCZENIA',
  'net.oppTurn':'RUCH PRZECIWNIKA','net.away':'PRZECIWNIK STRACIŁ POŁĄCZENIE','net.link':'BRAK POŁĄCZENIA, PONAWIAM...','net.noBot':'NIKOGO NIE MA, GRA BOT',
  'net.drawOffer':'PRZECIWNIK PROPONUJE REMIS','net.draw':'REMIS','net.drawSent':'ZAPROPONOWANO','net.drawTake':'PRZYJMIJ REMIS','net.claim':'ODBIERZ WYGRANĄ',
  'net.again':'REWANŻ','net.againSent':'CZEKAMY NA ODPOWIEDŹ','net.againTake':'PRZYJMIJ REWANŻ','net.left':'PRZECIWNIK WYSZEDŁ','net.cap':'ZBIŁ PRZECIWNIK',
  'res.netLose':'WYGRAŁ PRZECIWNIK.','res.abort':'PARTIA ANULOWANA.','rep.abort':'ANULOWANA',
  'reason.agreed':'REMIS ZA ZGODĄ','reason.left':'PRZECIWNIK WYSZEDŁ','reason.aborted':'ZA MAŁO RUCHÓW, BEZ WYNIKU','reason.lost':'SERWER ZAMKNĄŁ PARTIĘ',
  'err.offline':'Serwer nie odpowiedział. Spróbuj ponownie.','err.bad_pin':'Nie ma partii z tym PIN. Sprawdź cyfry albo poproś o nowy.','err.too_many_attempts':'Za dużo prób. Spróbuj za kilka minut.','err.chess_busy':'Teraz trwa za dużo partii. Spróbuj później.'
});
})();
