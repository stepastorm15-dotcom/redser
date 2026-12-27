/* RED SER — country onboarding, localized starter curricula and UI */
(function(){
'use strict';
const region=localStorage.getItem('redserRegion')||'ru';
const lang=region==='us'?'en':region==='de'?'de':'ru';
const bandsUS=[
{
'English Language Arts':['Phonics and word study','Reading comprehension','Sentences and punctuation','Story writing'],
'Mathematics':['Counting and place value','Addition and subtraction','Shapes and measurement','Patterns and data'],
'Science':['Living things','Weather and seasons','Plants and animals','Earth and space'],
'Social Studies':['Families and communities','Maps and directions','Rules and citizenship','People and traditions'],
'U.S. History':['Indigenous peoples and early America','American symbols','The founding of the United States','Important American leaders'],
'Geography':['Maps and globes','Continents and oceans','Landforms and water','Regions of the United States']
},
{
'English Language Arts':['Main idea and details','Vocabulary and context clues','Grammar and paragraphs','Informational writing'],
'Mathematics':['Multiplication and division','Fractions and decimals','Area and perimeter','Measurement and data'],
'Science':['Ecosystems and habitats','Matter and energy','Earth systems','Force and motion'],
'Social Studies':['Local and state government','Communities and economies','U.S. regions','Rights and responsibilities'],
'U.S. History':['Native nations of North America','Colonial America','American Revolution','The Constitution'],
'Geography':['U.S. states and capitals','Physical features of North America','Climate and resources','Maps and scale']
},
{
'English Language Arts':['Literary analysis','Argument and evidence','Grammar and language use','Research and presentation'],
'Mathematics':['Ratios and proportional reasoning','Rational numbers','Expressions and equations','Geometry and statistics'],
'Science':['Cells and organisms','Earth and space systems','Energy and waves','Engineering design'],
'Social Studies':['Civics and government','Economics and trade','World cultures','Historical sources'],
'U.S. History':['Colonial America','Revolution and Constitution','Civil War and Reconstruction','Industrialization and reform'],
'Geography':['World regions','Population and migration','Natural resources','Human-environment interaction']
},
{
'English Language Arts':['Rhetoric and composition','Literary interpretation','Research and citations','Media literacy'],
'Mathematics':['Algebra and functions','Geometry and trigonometry','Statistics and probability','Modeling and problem solving'],
'Science':['Biology and genetics','Chemistry and reactions','Physics and motion','Environmental science'],
'Social Studies':['American government','Personal finance and economics','Law and civic participation','Global issues'],
'U.S. History':['Founding era','Expansion and sectional conflict','Civil War and Reconstruction','Modern United States'],
'Geography':['Human geography','Physical geography','Globalization and trade','Environmental change']
}
];
const bandsDE=[
{
'Deutsch':['Laute und Buchstaben','Lesen und Verstehen','Wörter und Sätze','Erste Texte schreiben'],
'Mathematik':['Zahlen und Stellenwerte','Addition und Subtraktion','Formen und Größen','Muster und Sachaufgaben'],
'Naturwissenschaften':['Tiere und Pflanzen','Wetter und Jahreszeiten','Körper und Gesundheit','Wasser und Umwelt'],
'Geschichte':['Familie und früheres Leben','Spuren der Vergangenheit','Orte und Traditionen','Zeit und Zeitleisten'],
'Geografie':['Orientierung und Karten','Deutschland und seine Regionen','Landschaften und Gewässer','Europa entdecken'],
'Englisch':['Begrüßungen und Alltag','Wortschatz: Familie und Schule','Einfache Sätze','Farben, Zahlen und Dinge']
},
{
'Deutsch':['Wortarten und Satzbau','Rechtschreibung','Lesestrategien','Erzählende und sachliche Texte'],
'Mathematik':['Multiplikation und Division','Brüche und Dezimalzahlen','Flächen und Umfang','Größen und Daten'],
'Naturwissenschaften':['Pflanzen und Ökosysteme','Stoffe und Eigenschaften','Kräfte und Bewegung','Erde und Weltall'],
'Geschichte':['Antike und frühe Kulturen','Mittelalter','Städte und Handel','Quellen untersuchen'],
'Geografie':['Deutschland in Europa','Klima und Vegetation','Flüsse und Gebirge','Bevölkerung und Wirtschaft'],
'Englisch':['Present simple','Past simple','Wortschatz und Dialoge','Lesen und Hörverstehen']
},
{
'Deutsch':['Grammatik und Zeichensetzung','Argumentieren und Erörtern','Literarische Texte analysieren','Informieren und Präsentieren'],
'Mathematik':['Rationale Zahlen und Prozent','Terme und Gleichungen','Geometrie und Funktionen','Statistik und Wahrscheinlichkeit'],
'Naturwissenschaften':['Zellen und Vererbung','Energie und Elektrizität','Chemische Stoffe und Reaktionen','Ökologie und Klima'],
'Geschichte':['Frühe Neuzeit','Aufklärung und Revolutionen','Industrialisierung','Deutschland im 20. Jahrhundert'],
'Geografie':['Europa und Weltregionen','Migration und Bevölkerung','Wirtschaftsräume','Nachhaltigkeit und Klima'],
'Englisch':['Zeiten und Grammatik','Reading comprehension','Writing and argumentation','Culture and communication']
},
{
'Deutsch':['Textanalyse und Interpretation','Sprache und Kommunikation','Wissenschaftliches Schreiben','Literatur und Epochen'],
'Mathematik':['Analysis und Funktionen','Vektoren und Geometrie','Stochastik','Mathematische Modellierung'],
'Naturwissenschaften':['Genetik und Evolution','Organische Chemie','Mechanik und Elektrizität','Umwelt und Nachhaltigkeit'],
'Geschichte':['Deutsche Geschichte seit 1945','Demokratie und Diktatur','Europa im Wandel','Internationale Beziehungen'],
'Geografie':['Globalisierung','Stadt- und Raumentwicklung','Weltwirtschaft','Klimawandel und Ressourcen'],
'Englisch':['Advanced reading','Essay writing','Grammar in context','Global English and culture']
}
];
function bandIndex(g){return g<=2?0:g<=5?1:g<=8?2:3}
function makeQuestions(country,grade,subject,topic){
 const g=Number(grade),de=country==='de';
 const q=(question,answers,correct)=>({q:question,a:answers,c:correct,t:topic});
 if(subject==='Mathematics'||subject==='Mathematik'){
  if(g<=2)return [q(de?'Was ist 4 + 3?':'What is 4 + 3?',['6','7','8','9'],1),q(de?'Was ist 9 − 2?':'What is 9 − 2?',['6','7','8','5'],1),q(de?'Welche Zahl ist größer: 12 oder 9?':'Which number is greater: 12 or 9?',['9','12','Beide gleich','Keine'],1),q(de?'Wie viele Ecken hat ein Dreieck?':'How many corners does a triangle have?',['2','3','4','5'],1)];
  if(g<=5)return [q(de?'Wie viel ist 6 × 7?':'What is 6 × 7?',['36','42','48','56'],1),q(de?'Wie viel ist 81 ÷ 9?':'What is 81 ÷ 9?',['8','9','10','11'],1),q(de?'Welche Zahl ist ein Vielfaches von 5?':'Which number is a multiple of 5?',['22','31','45','48'],2),q(de?'Wie viel ist die Hälfte von 30?':'What is half of 30?',['10','12','15','20'],2)];
  if(g<=8)return [q(de?'Wie viel sind 25 % von 80?':'What is 25% of 80?',['10','15','20','25'],2),q(de?'Löse: x + 7 = 15.':'Solve: x + 7 = 15.',['6','7','8','9'],2),q(de?'Welche Zahl ist eine Primzahl?':'Which number is prime?',['21','27','29','35'],2),q(de?'Wie groß ist die Winkelsumme im Dreieck?':'What is the sum of the angles in a triangle?',['90°','180°','270°','360°'],1)];
  return [q(de?'Löse: 3x = 21.':'Solve: 3x = 21.',['6','7','8','9'],1),q(de?'Was ist 2⁵?':'What is 2⁵?',['16','24','32','64'],2),q(de?'Wie lautet die Steigung von y = 2x + 3?':'What is the slope of y = 2x + 3?',['2','3','5','-2'],0),q(de?'Wie viel sind 15 % von 200?':'What is 15% of 200?',['15','20','30','35'],2)];
 }
 if(subject==='English Language Arts')return [q('Which word is a noun?',['quickly','teacher','run','blue'],1),q('Which sentence is a question?',['I like books.','Where are you?','The sky is blue.','We went home.'],1),q('Choose the correct verb: She ___ to school.',['go','goes','going','gone'],1),q('What is the main idea of a text?',['A small detail','The central point','The last word','The title only'],1)];
 if(subject==='Deutsch')return [q('Welches Wort ist ein Nomen?',['schnell','laufen','Hund','blau'],2),q('Wie schreibt man Nomen im Deutschen?',['immer klein','groß','nur am Satzende','kursiv'],1),q('Welcher Satz endet mit einem Fragezeichen?',['Ich lese.','Wie heißt du?','Heute ist Montag.','Das ist gut.'],1),q('Was ist ein Verb?',['ein Tunwort','ein Namenwort','ein Artikel','ein Satzzeichen'],0)];
 if(subject==='Englisch')return [q("What does 'book' mean?",['Haus','Buch','Baum','Wasser'],1),q('Choose the correct form: I ___ a student.',['am','is','are','be'],0),q("What is the plural of 'cat'?",['cates','cat','cats','caties'],2),q("What does 'thank you' mean?",['Guten Morgen','Bitte','Danke','Auf Wiedersehen'],2)];
 if(subject==='Science'||subject==='Naturwissenschaften'){
  return de?[q('Welches Gas nehmen Pflanzen bei der Fotosynthese auf?',['Sauerstoff','Kohlenstoffdioxid','Stickstoff','Wasserstoff'],1),q('In welchem Zustand ist Eis?',['flüssig','gasförmig','fest','plasma'],2),q('Welches Organ pumpt Blut durch den Körper?',['Lunge','Herz','Magen','Leber'],1),q('Welche Kraft zieht Gegenstände zur Erde?',['Magnetismus','Reibung','Schwerkraft','Auftrieb'],2)]:[q('Which gas do plants absorb during photosynthesis?',['Oxygen','Carbon dioxide','Nitrogen','Hydrogen'],1),q('What state of matter is ice?',['Liquid','Gas','Solid','Plasma'],2),q('Which organ pumps blood through the body?',['Lungs','Heart','Stomach','Liver'],1),q('Which force pulls objects toward Earth?',['Magnetism','Friction','Gravity','Buoyancy'],2)];
 }
 if(subject==='Social Studies')return [q('What is a law?',['A rule made by government','A kind of map','A weather report','A sport'],0),q('What is a citizen?',['A person who belongs to a country','A mountain','A type of plant','A planet'],0),q('Why do communities have local governments?',['To make local decisions and services','To change the weather','To move continents','To stop learning'],0),q('What does a map key explain?',['Map symbols','The map price','The paper size','The date only'],0)];
 if(subject==='U.S. History')return [q('Which document announced the colonies’ independence in 1776?',['The Constitution','The Declaration of Independence','The Bill of Rights','The Emancipation Proclamation'],1),q('What is the capital of the United States?',['New York','Los Angeles','Washington, D.C.','Boston'],2),q('Which branch of government makes federal laws?',['Executive','Legislative','Judicial','Military'],1),q('What are the first ten amendments called?',['The Bill of Rights','The Articles','The Federalist Papers','The Preamble'],0)];
 if(subject==='Geschichte')return [q('In welchem Jahr wurde Deutschland wiedervereinigt?',['1945','1961','1989','1990'],3),q('Wie heißt das Parlament der Bundesrepublik Deutschland?',['Bundesrat','Bundestag','Landtag','Stadtrat'],1),q('Welche Epoche folgte auf das Mittelalter?',['Antike','Frühe Neuzeit','Steinzeit','Bronzezeit'],1),q('Was ist eine historische Quelle?',['Ein Zeugnis aus der Vergangenheit','Ein Wetterbericht','Ein Märchen ohne Bezug','Eine Rechenregel'],0)];
 if(subject==='Geography'||subject==='Geografie')return de?[q('Wie heißt die Hauptstadt Deutschlands?',['München','Berlin','Hamburg','Bonn'],1),q('Welcher Fluss fließt durch Köln?',['Elbe','Donau','Rhein','Oder'],2),q('Welches Gebirge liegt im Süden Deutschlands?',['Harz','Alpen','Eifel','Taunus'],1),q('Auf welchem Kontinent liegt Deutschland?',['Asien','Afrika','Europa','Australien'],2)]:[q('Which ocean borders California?',['Atlantic Ocean','Pacific Ocean','Indian Ocean','Arctic Ocean'],1),q('On which continent is the United States?',['Europe','Asia','North America','Africa'],2),q('Which river system is the largest in the United States?',['Mississippi–Missouri','Colorado–Green','Hudson–Delaware','Rio Grande only'],0),q('What do lines of latitude measure?',['Distance north or south of the Equator','Height above sea level','Time zones only','Ocean depth'],0)];
 return [q(de?'Was hilft uns, die Vergangenheit zu verstehen?':'What helps us understand the past?',['Quellen','Wetter','Farben','Musik'],0),q(de?'Welche Information zeigt eine Karte?':'What information can a map show?',['Orte und Entfernungen','Nur Geschichten','Nur Zahlen','Nur Musik'],0),q(de?'Warum lernen wir dieses Thema?':'Why do we study this topic?',['Um Zusammenhänge zu verstehen','Um nichts zu üben','Nur zum Auswendiglernen','Damit Karten verschwinden'],0),q(de?'Was ist ein Beispiel für Teamarbeit?':'Which is an example of teamwork?',['Gemeinsam ein Problem lösen','Allein alles verstecken','Nicht zuhören','Aufgeben'],0)];
}
const catalogs={us:{},de:{}},questionBanks={us:{},de:{}};
for(let g=1;g<=12;g++){
 const band=bandsUS[bandIndex(g)];catalogs.us[g]={};
 Object.entries(band).forEach(([subject,topics])=>{catalogs.us[g][subject]=topics.slice();topics.forEach(topic=>questionBanks.us[g+'|'+subject+'|'+topic]=makeQuestions('us',g,subject,topic));});
}
for(let g=1;g<=13;g++){
 const band=bandsDE[bandIndex(g)];catalogs.de[g]={};
 Object.entries(band).forEach(([subject,topics])=>{catalogs.de[g][subject]=topics.slice();topics.forEach(topic=>questionBanks.de[g+'|'+subject+'|'+topic]=makeQuestions('de',g,subject,topic));});
}
const subjectSets={
us:[
{id:'us_ela',name:'English Language Arts',icon:'📚'},
{id:'us_math',name:'Mathematics',icon:'🧮'},
{id:'us_science',name:'Science',icon:'🔬'},
{id:'us_social',name:'Social Studies',icon:'🏛️'},
{id:'us_history',name:'U.S. History',icon:'🗽'},
{id:'us_geo',name:'Geography',icon:'🌎'}
],
de:[
{id:'de_deutsch',name:'Deutsch',icon:'📚'},
{id:'de_math',name:'Mathematik',icon:'🧮'},
{id:'de_science',name:'Naturwissenschaften',icon:'🔬'},
{id:'de_history',name:'Geschichte',icon:'🏛️'},
{id:'de_geo',name:'Geografie',icon:'🌍'},
{id:'de_english',name:'Englisch',icon:'🇬🇧'}
]
};
if(region!=='ru'){
 window.REDSER_CURRICULUM=catalogs[region];
 window.REDSER_CURRICULUM_QUESTIONS=questionBanks[region];
}
window.REDSER_REGION={id:region,lang:lang,maxGrade:region==='de'?13:region==='us'?12:11};
window.REDSER_REGION_APPLY=function(subjects,data){
 if(region==='ru')return;
 subjects.splice(0,subjects.length,...subjectSets[region].map(s=>({...s,topics:[]})));
 data.unlocked=[...new Set([...(Array.isArray(data.unlocked)?data.unlocked:[]),...subjects.map(s=>s.id)])];
 data.region=region;
};
const dicts={
en:{
'Повторяй. Учись. Открывай!':'Review. Learn. Explore!','Школьные вопросы в удобном игровом формате.':'School practice in a fun, game-based format.','ТВОЁ ПРИКЛЮЧЕНИЕ':'YOUR ADVENTURE','🐦 Академия RED SER':'🐦 RED SER Academy','Учись, открывай новые ранги и собирай достижения.':'Learn, unlock new ranks and collect achievements.','УРОВЕНЬ':'LEVEL','Новичок':'Beginner','Каждый верный ответ приносит опыт. Идеальная тренировка даёт бонус!':'Every correct answer earns XP. A perfect round gives a bonus!','Начать приключение →':'Start adventure →','1. Выбери предмет':'1. Choose a subject','2. Настрой задания':'2. Set up your practice','Класс':'Grade','Сложность':'Difficulty','Обычная':'Normal','Облегчённая (−40% награды)':'Easy (−40% reward)','Повышенная (+50% награды)':'Hard (+50% reward)','Количество вопросов':'Number of questions','Тема':'Topic','Параграф (необязательно)':'Section (optional)','Например: §12 или Древний Египет':'For example: §12 or Ancient Egypt','Начать задания →':'Start practice →','Параграф помогает обозначить нужную тему. Вопросы перемешиваются, а уже показанные сохраняются и не повторяются до полного прохождения набора.':'A section helps identify the topic. Questions are shuffled and shown questions are not repeated until the set is completed.','Мой прогресс':'My progress','Редкоины':'Redcoins','Верных ответов':'Correct answers','Пройдено вопросов':'Questions completed','Миссии и достижения':'Missions and achievements','Миссия дня':'Daily mission','Ответь правильно на 5 вопросов сегодня.':'Answer 5 questions correctly today.','Серия занятий':'Daily streak','Занимайся каждый день.':'Open the app every day to grow your streak.','Значки':'Badges','Награды за учебные успехи.':'Rewards for learning milestones.','Повторить ошибки':'Review mistakes','Забрать награду дня':'Claim daily reward','Магазин редкоинов':'Redcoin shop','Мой профиль':'My profile','Игровой клуб RED SER':'RED SER game club','Тренируйся по школьным предметам, зарабатывай редкоины и делись результатами.':'Practice school subjects, earn Redcoins and share your results.','Начать задания':'Start practice','Выбери правильный ответ.':'Choose the correct answer.','Введи ответ самостоятельно.':'Enter your answer.','Верно!':'Correct!','Пока неверно. Попробуй ещё раз — редкоины начисляются только за верный ответ.':'Not quite. Try again — Redcoins are awarded for correct answers.','Задания завершены!':'Practice completed!','Забрать награду дня':'Claim daily reward','Давно не виделись! Возвращайся к занятиям — твоя серия ждёт продолжения.':'Welcome back! Ready to keep learning and build your streak?','Аккаунт и сохранение':'Account and progress backup','Сохранение по коду из электронной почты пока не подключено. Для настоящего входа с кодом нужен защищённый сервер и почтовый сервис. Сейчас прогресс хранится на этом устройстве. Напоминания по электронной почте тоже пока недоступны; при возвращении после перерыва приложение покажет сообщение.':'Email one-time-code sign-in is not connected yet. It requires a secure backend and an email service. Progress is currently saved on this device. Email reminders are also unavailable; the app can show a reminder when you return.','Сменить страну':'Change country','Включить уведомления':'Enable notifications','Ради чего ты пришёл в RED SER?':'What brings you to RED SER?','Повторять школьные темы':'Review school topics','Помогать ребёнку учиться':'Help a child learn','Просто посмотреть':'Just exploring','Продолжить':'Continue','Назад':'Back','Выбери страну':'Choose your country','Выбери цель обучения':'Choose your learning goal','Твоя программа и язык приложения будут зависеть от выбранной страны.':'Your curriculum and app language will match the country you choose.','Прогресс пока сохраняется на этом устройстве.':'For now, progress is saved on this device.','Россия':'Russia','США':'United States','Германия':'Germany',
'🎯 Разминка':'🎯 Warm-up','Правильно ответь на 5 вопросов':'Answer 5 questions correctly','🧠 Мастер тем':'🧠 Topic master','Набери 15 верных ответов':'Get 15 correct answers','🚀 Большой забег':'🚀 Big run','Заверши 3 тренировки':'Complete 3 practice rounds','↗ Отправить результат':'↗ Share result','Закончить':'Finish','🌐 Redser Online — игра с другом через интернет':'🌐 Redser Online — play with a friend online','Создай комнату и отправь её код другу. Каждый играет со своего телефона. Оба получают одинаковые вопросы одновременно.':'Create a room and send its code to a friend. Each person plays on their own device and gets the same questions.','Первый запуск: создай Firebase-проект, включи Anonymous Authentication и Realtime Database, затем вставь настройки веб-приложения ниже. Подробная инструкция есть в README.':'First setup: create a Firebase project, enable Anonymous Authentication and Realtime Database, then paste your web app settings below. See the README for instructions.','Настройки Firebase (JSON)':'Firebase settings (JSON)','Сохранить настройки и подключиться':'Save settings and connect','☁️ Проверяем подключение и облачное сохранение…':'☁️ Checking connection and cloud save…','Твоё имя':'Your name','Код комнаты друга':'Friend’s room code','Создать комнату':'Create room','Войти по коду':'Join with code','Подключение к игровому серверу…':'Connecting to game server…','Комната':'Room','Скопировать код':'Copy code','Ожидаем второго игрока…':'Waiting for another player…','Игрок 1':'Player 1','Игрок 2':'Player 2','Раунд':'Round','Начать игру':'Start game','Отправь код другу. Когда он подключится, можно начинать.':'Send the code to a friend. Start when they join.','Redser Online':'Redser Online','Ответь на вопрос.':'Answer the question.','Следующий вопрос →':'Next question →','Выйти из комнаты':'Leave room','⚔️ Дуэль с другом':'⚔️ Duel with a friend','Локальная дуэль на одном телефоне: передавайте устройство по очереди. Для игры с разных телефонов используйте Redser Online выше.':'Local duel on one device: take turns passing it to each other. For different devices, use Redser Online above.','Вопросов каждому':'Questions per player','Начать дуэль ⚔️':'Start duel ⚔️','Важно: эта версия дуэли рассчитана на двух игроков рядом, на одном устройстве. Для игры с разных телефонов через интернет понадобится подключённый сервер.':'Note: this duel is for two players sharing one device. Online play across devices requires a connected server.','Ход игрока 1':'Player 1’s turn','Выйти из дуэли':'Leave duel','Ошибки, на которые ты отвечал неправильно, появятся здесь для повторения.':'Questions you answered incorrectly will appear here for review.','🪶 Подсказка на следующий вопрос':'🪶 Hint for the next question','Показывает небольшую подсказку перед ответом.':'Shows a small hint before you answer.','🌱 Открыть английский язык':'🌱 Unlock English','Новые задания по английскому.':'New English practice questions.','🧬 Открыть биологию':'🧬 Unlock biology','Новые задания по биологии.':'New biology questions.','⚗️ Открыть физику':'⚗️ Unlock physics','Новые задания по физике.':'New physics questions.','🌍 Открыть географию':'🌍 Unlock geography','Материки, океаны и страны.':'Continents, countries and regions.','🚀 Центр активности RED SER':'🚀 RED SER activity center','Твой профиль, ежедневные контракты, сундук недели и коллекция наград.':'Your profile, daily tasks, weekly chest and reward collection.','Имя игрока':'Player name','Аватар':'Avatar','Сохранить профиль':'Save profile','📜 Контракты дня':'📜 Daily challenges','Задания обновляются каждый день. Награду за каждое выполненное задание можно забрать один раз.':'Challenges reset daily. Each completed challenge can be claimed once.','🎁 Сундук недели':'🎁 Weekly chest','Открыть сундук':'Open chest','Собирай верные ответы в течение недели.':'Collect correct answers throughout the week.','🏆 Коллекция карточек':'🏆 Card collection','Карточки открываются за общий учебный прогресс.':'Cards unlock as you make learning progress.','🎲 Случайная тренировка':'🎲 Random practice','👑 Босс-раунд · 15 вопросов':'👑 Boss round · 15 questions','⬆ К выбору предмета':'⬆ Back to subjects'
},
de:{
'Повторяй. Учись. Открывай!':'Wiederholen. Lernen. Entdecken!','Школьные вопросы в удобном игровом формате.':'Schulwissen spielerisch trainieren.','ТВОЁ ПРИКЛЮЧЕНИЕ':'DEIN ABENTEUER','🐦 Академия RED SER':'🐦 RED SER Akademie','Учись, открывай новые ранги и собирай достижения.':'Lerne, schalte neue Ränge frei und sammle Erfolge.','УРОВЕНЬ':'LEVEL','Новичок':'Anfänger','Каждый верный ответ приносит опыт. Идеальная тренировка даёт бонус!':'Jede richtige Antwort bringt Erfahrung. Eine perfekte Runde gibt einen Bonus!','Начать приключение →':'Abenteuer starten →','1. Выбери предмет':'1. Fach auswählen','2. Настрой задания':'2. Übung einstellen','Класс':'Klassenstufe','Сложность':'Schwierigkeit','Обычная':'Normal','Облегчённая (−40% награды)':'Leicht (−40% Belohnung)','Повышенная (+50% награды)':'Schwer (+50% Belohnung)','Количество вопросов':'Anzahl der Fragen','Тема':'Thema','Параграф (необязательно)':'Abschnitt (optional)','Например: §12 или Древний Египет':'Zum Beispiel: §12 oder Altes Ägypten','Начать задания →':'Übung starten →','Параграф помогает обозначить нужную тему. Вопросы перемешиваются, а уже показанные сохраняются и не повторяются до полного прохождения набора.':'Ein Abschnitt hilft bei der Themenwahl. Fragen werden gemischt und erst nach dem ganzen Satz wiederholt.','Мой прогресс':'Mein Fortschritt','Редкоины':'Redcoins','Верных ответов':'Richtige Antworten','Пройдено вопросов':'Beantwortete Fragen','Миссии и достижения':'Missionen und Erfolge','Миссия дня':'Tagesmission','Ответь правильно на 5 вопросов сегодня.':'Beantworte heute 5 Fragen richtig.','Серия занятий':'Tägliche Serie','Занимайся каждый день.':'Öffne die App jeden Tag, um deine Serie auszubauen.','Значки':'Abzeichen','Награды за учебные успехи.':'Belohnungen für Lernerfolge.','Повторить ошибки':'Fehler wiederholen','Забрать награду дня':'Tagesbelohnung abholen','Магазин редкоинов':'Redcoin-Shop','Мой профиль':'Mein Profil','Игровой клуб RED SER':'RED SER Spielclub','Тренируйся по школьным предметам, зарабатывай редкоины и делись результатами.':'Übe Schulfächer, sammle Redcoins und teile deine Ergebnisse.','Начать задания':'Übung starten','Выбери правильный ответ.':'Wähle die richtige Antwort.','Введи ответ самостоятельно.':'Gib deine Antwort ein.','Верно!':'Richtig!','Пока неверно. Попробуй ещё раз — редкоины начисляются только за верный ответ.':'Noch nicht richtig. Versuche es erneut — Redcoins gibt es für richtige Antworten.','Задания завершены!':'Übung abgeschlossen!','Давно не виделись! Возвращайся к занятиям — твоя серия ждёт продолжения.':'Schön, dass du wieder da bist! Deine Lernserie wartet auf dich.','Аккаунт и сохранение':'Konto und Fortschritt sichern','Сохранение по коду из электронной почты пока не подключено. Для настоящего входа с кодом нужен защищённый сервер и почтовый сервис. Сейчас прогресс хранится на этом устройстве.':'Die Anmeldung mit E-Mail-Code ist noch nicht eingerichtet. Dafür werden ein sicherer Server und ein E-Mail-Dienst benötigt. Dein Fortschritt wird derzeit auf diesem Gerät gespeichert. E-Mail-Erinnerungen sind ebenfalls noch nicht verfügbar; beim nächsten Öffnen erscheint ein Hinweis.','Сменить страну':'Land ändern','Включить уведомления':'Benachrichtigungen aktivieren','Ради чего ты пришёл в RED SER?':'Was führt dich zu RED SER?','Повторять школьные темы':'Schulthemen wiederholen','Помогать ребёнку учиться':'Ein Kind beim Lernen unterstützen','Просто посмотреть':'Einfach umsehen','Продолжить':'Weiter','Назад':'Zurück','Выбери страну':'Land auswählen','Выбери цель обучения':'Lernziel auswählen','Твоя программа и язык приложения будут зависеть от выбранной страны.':'Lehrplan und App-Sprache richten sich nach dem gewählten Land.','Прогресс пока сохраняется на этом устройстве.':'Der Fortschritt wird vorerst auf diesem Gerät gespeichert.','Россия':'Russland','США':'USA','Германия':'Deutschland',
'🎯 Разминка':'🎯 Aufwärmrunde','Правильно ответь на 5 вопросов':'Beantworte 5 Fragen richtig','🧠 Мастер тем':'🧠 Themenprofi','Набери 15 верных ответов':'Erreiche 15 richtige Antworten','🚀 Большой забег':'🚀 Großer Lauf','Заверши 3 тренировки':'Schließe 3 Übungen ab','↗ Отправить результат':'↗ Ergebnis teilen','Закончить':'Beenden','🌐 Redser Online — игра с другом через интернет':'🌐 Redser Online — online mit Freunden spielen','Создай комнату и отправь её код другу. Каждый играет со своего телефона. Оба получают одинаковые вопросы одновременно.':'Erstelle einen Raum und sende den Code an einen Freund. Jeder spielt auf dem eigenen Gerät und erhält dieselben Fragen.','Первый запуск: создай Firebase-проект, включи Anonymous Authentication и Realtime Database, затем вставь настройки веб-приложения ниже. Подробная инструкция есть в README.':'Ersteinrichtung: Erstelle ein Firebase-Projekt, aktiviere Anonymous Authentication und Realtime Database und füge unten die Web-App-Einstellungen ein. Details stehen in der README.','Настройки Firebase (JSON)':'Firebase-Einstellungen (JSON)','Сохранить настройки и подключиться':'Einstellungen speichern und verbinden','☁️ Проверяем подключение и облачное сохранение…':'☁️ Verbindung und Cloud-Speicherung werden geprüft…','Твоё имя':'Dein Name','Код комнаты друга':'Raumcode des Freundes','Создать комнату':'Raum erstellen','Войти по коду':'Mit Code beitreten','Подключение к игровому серверу…':'Verbindung zum Spielserver…','Комната':'Raum','Скопировать код':'Code kopieren','Ожидаем второго игрока…':'Warte auf einen zweiten Spieler…','Игрок 1':'Spieler 1','Игрок 2':'Spieler 2','Раунд':'Runde','Начать игру':'Spiel starten','Отправь код другу. Когда он подключится, можно начинать.':'Sende den Code an einen Freund. Sobald er beitritt, könnt ihr starten.','Redser Online':'Redser Online','Ответь на вопрос.':'Beantworte die Frage.','Следующий вопрос →':'Nächste Frage →','Выйти из комнаты':'Raum verlassen','⚔️ Дуэль с другом':'⚔️ Duell mit einem Freund','Локальная дуэль на одном телефоне: передавайте устройство по очереди. Для игры с разных телефонов используйте Redser Online выше.':'Lokales Duell auf einem Gerät: Gebt das Gerät abwechselnd weiter. Für verschiedene Geräte nutzt Redser Online.','Вопросов каждому':'Fragen pro Spieler','Начать дуэль ⚔️':'Duell starten ⚔️','Важно: эта версия дуэли рассчитана на двух игроков рядом, на одном устройстве. Для игры с разных телефонов через интернет понадобится подключённый сервер.':'Hinweis: Dieses Duell ist für zwei Spieler an einem Gerät gedacht. Für Online-Spiele auf mehreren Geräten ist ein Server nötig.','Ход игрока 1':'Spieler 1 ist am Zug','Выйти из дуэли':'Duell verlassen','Ошибки, на которые ты отвечал неправильно, появятся здесь для повторения.':'Falsch beantwortete Fragen erscheinen hier zum Wiederholen.','🪶 Подсказка на следующий вопрос':'🪶 Hinweis für die nächste Frage','Показывает небольшую подсказку перед ответом.':'Zeigt vor der Antwort einen kleinen Hinweis.','🌱 Открыть английский язык':'🌱 Englisch freischalten','Новые задания по английскому.':'Neue Englischaufgaben.','🧬 Открыть биологию':'🧬 Biologie freischalten','Новые задания по биологии.':'Neue Biologieaufgaben.','⚗️ Открыть физику':'⚗️ Physik freischalten','Новые задания по физике.':'Neue Physikaufgaben.','🌍 Открыть географию':'🌍 Geografie freischalten','Материки, океаны и страны.':'Kontinente, Länder und Regionen.','🚀 Центр активности RED SER':'🚀 RED SER Aktivitätszentrum','Твой профиль, ежедневные контракты, сундук недели и коллекция наград.':'Dein Profil, tägliche Aufgaben, Wochentruhe und Belohnungen.','Имя игрока':'Spielername','Аватар':'Avatar','Сохранить профиль':'Profil speichern','📜 Контракты дня':'📜 Tagesaufgaben','Задания обновляются каждый день. Награду за каждое выполненное задание можно забрать один раз.':'Die Aufgaben werden täglich erneuert. Jede Belohnung kann einmal abgeholt werden.','🎁 Сундук недели':'🎁 Wochentruhe','Открыть сундук':'Truhe öffnen','Собирай верные ответы в течение недели.':'Sammle die ganze Woche richtige Antworten.','🏆 Коллекция карточек':'🏆 Kartensammlung','Карточки открываются за общий учебный прогресс.':'Karten werden durch Lernfortschritte freigeschaltet.','🎲 Случайная тренировка':'🎲 Zufällige Übung','👑 Босс-раунд · 15 вопросов':'👑 Bossrunde · 15 Fragen','⬆ К выбору предмета':'⬆ Zur Fächerauswahl'
}
};
window.REDSER_TRANSLATIONS=dicts[lang]||{};
window.REDSER_REGION_UI_INIT=function(){
 const cfg=window.REDSER_REGION||{id:'ru',lang:'ru',maxGrade:11};
 const t=window.REDSER_TRANSLATIONS||{};
 const dateKey=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
 function translateTree(root){
  if(cfg.lang==='ru')return;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  let node;while((node=walker.nextNode())){const old=node.nodeValue,trim=old.trim();if(t[trim])node.nodeValue=old.replace(trim,t[trim]);}
  root.querySelectorAll?.('[placeholder],[aria-label],[title]').forEach(el=>['placeholder','aria-label','title'].forEach(a=>{const v=el.getAttribute(a);if(v&&t[v])el.setAttribute(a,t[v]);}));
 }
 document.documentElement.lang=cfg.lang;
 const grade=document.getElementById('grade');
 if(grade){const selected=grade.value||'5';grade.innerHTML='';for(let i=1;i<=cfg.maxGrade;i++){const o=document.createElement('option');o.value=String(i);o.textContent=String(i);if(String(i)===selected)o.selected=true;grade.append(o);}if(!grade.value)grade.value=String(Math.min(5,cfg.maxGrade));}
 const missions=document.getElementById('dailyBtn')?.closest('section');
 if(missions&&!document.getElementById('redserAccountPanel')){
  const panel=document.createElement('section');panel.id='redserAccountPanel';panel.className='panel';
  panel.innerHTML='<h2 style="margin-top:0">☁️ Аккаунт и сохранение</h2><p class="muted">Сохранение по коду из электронной почты пока не подключено. Для настоящего входа с кодом нужен защищённый сервер и почтовый сервис. Сейчас прогресс хранится на этом устройстве. Напоминания по электронной почте тоже пока недоступны; при возвращении после перерыва приложение покажет сообщение.</p><div class="row"><button class="secondary tiny" id="redserChangeRegion">Сменить страну</button><button class="secondary tiny" id="redserEnableNotifications">Включить уведомления</button></div>';
  missions.insertAdjacentElement('afterend',panel);
  panel.querySelector('#redserChangeRegion').onclick=()=>{localStorage.removeItem('redserOnboardingDone');showOnboarding();};
  panel.querySelector('#redserEnableNotifications').onclick=async()=>{if(!('Notification'in window)){if(typeof toast==='function')toast('Уведомления не поддерживаются в этом браузере.');return;}try{const permission=await Notification.requestPermission();if(typeof toast==='function')toast(permission==='granted'?'Уведомления включены.':'Разрешение на уведомления не получено.');}catch(e){if(typeof toast==='function')toast('Не удалось включить уведомления.');}};
 }
 function applyLocale(){translateTree(document.body);const obs=new MutationObserver(records=>records.forEach(r=>{if(r.type==='characterData')translateTree(r.target.parentElement||document.body);else r.addedNodes.forEach(n=>{if(n.nodeType===Node.TEXT_NODE)translateTree(n.parentElement||document.body);else if(n.nodeType===Node.ELEMENT_NODE)translateTree(n);});}));obs.observe(document.body,{subtree:true,childList:true,characterData:true});}
 function showOnboarding(){
  if(document.getElementById('redserOnboarding'))return;
  let chosen=localStorage.getItem('redserRegion')||'ru';
  const labels={
   ru:{title:'Добро пожаловать в RED SER!',sub:'Выбери страну — мы подберём школьную программу и язык приложения.',goal:'Ради чего ты пришёл в RED SER?',review:'Повторять школьные темы',child:'Помогать ребёнку учиться',explore:'Просто посмотреть',save:'Продолжить',note:'Вход по коду из электронной почты пока не подключён. Прогресс пока будет сохраняться на этом устройстве.',countries:['Россия','США','Германия']},
   en:{title:'Welcome to RED SER!',sub:'Choose your country to set your school curriculum and app language.',goal:'What brings you to RED SER?',review:'Review school topics',child:'Help a child learn',explore:'Just exploring',save:'Continue',note:'Email sign-in codes are not connected yet. For now, progress will be saved on this device.',countries:['Russia','United States','Germany']},
   de:{title:'Willkommen bei RED SER!',sub:'Wähle dein Land für den passenden Lehrplan und die App-Sprache.',goal:'Was führt dich zu RED SER?',review:'Schulthemen wiederholen',child:'Ein Kind beim Lernen unterstützen',explore:'Einfach umsehen',save:'Weiter',note:'Die Anmeldung mit E-Mail-Code ist noch nicht eingerichtet. Der Fortschritt wird vorerst auf diesem Gerät gespeichert.',countries:['Russland','USA','Deutschland']}
  };
  const root=document.createElement('div');root.id='redserOnboarding';
  root.innerHTML='<div class="redser-onboard-card"><div class="redser-onboard-logo"><img src="./redser-app-icon.png" alt="RED SER"><b>RED SER</b></div><h1 id="redserOnTitle"></h1><p id="redserOnSub"></p><div id="redserOnContent"></div></div>';
  const style=document.createElement('style');style.textContent='#redserOnboarding{position:fixed;inset:0;z-index:100000;background:#f6f5f6;display:grid;place-items:center;padding:18px;overflow:auto}#redserOnboarding .redser-onboard-card{width:min(100%,520px);background:#fff;border:1px solid #e9e6e9;border-radius:24px;padding:24px;box-shadow:0 18px 60px #241c3020}#redserOnboarding .redser-onboard-logo{display:flex;align-items:center;gap:10px;color:#c91f2d;font-size:23px;font-weight:900}#redserOnboarding .redser-onboard-logo img{width:48px;height:48px;object-fit:contain;border-radius:12px}#redserOnboarding h1{font-size:26px;line-height:1.15;margin:18px 0 8px}#redserOnboarding p{color:#77747c;margin:0 0 18px}#redserOnboarding .redser-country-grid,#redserOnboarding .redser-goal-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}#redserOnboarding .redser-choice{background:#fff;color:#25242a;border:1px solid #e9e6e9;border-radius:15px;padding:15px 8px;min-height:88px;font-weight:800;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px}#redserOnboarding .redser-choice.selected{border:2px solid #c91f2d;background:#fff3f4;color:#c91f2d}#redserOnboarding .redser-choice span{font-size:27px}#redserOnboarding .redser-onboard-actions{display:flex;justify-content:space-between;gap:10px;margin-top:18px}#redserOnboarding .redser-note{font-size:12px;background:#fff8df;border-radius:12px;padding:12px;margin-top:16px}@media(max-width:420px){#redserOnboarding .redser-country-grid,#redserOnboarding .redser-goal-grid{grid-template-columns:1fr}}';
  document.head.append(style);document.body.append(root);
  let step=1,goal='review';
  function paint(){
   const l=labels[chosen==='us'?'en':chosen==='de'?'de':'ru'];
   root.querySelector('#redserOnTitle').textContent=step===1?l.title:l.goal;
   root.querySelector('#redserOnSub').textContent=step===1?l.sub:'';
   const host=root.querySelector('#redserOnContent');
   if(step===1){
    const flags=['🇷🇺','🇺🇸','🇩🇪'],ids=['ru','us','de'];
    host.innerHTML='<div class="redser-country-grid">'+ids.map((id,i)=>'<button class="redser-choice '+(chosen===id?'selected':'')+'" data-country="'+id+'"><span>'+flags[i]+'</span>'+l.countries[i]+'</button>').join('')+'</div><div class="redser-onboard-actions"><span></span><button id="redserOnNext">'+l.save+' →</button></div>';
    host.querySelectorAll('[data-country]').forEach(b=>b.onclick=()=>{chosen=b.dataset.country;paint();});
    host.querySelector('#redserOnNext').onclick=()=>{step=2;paint();};
   }else{
    host.innerHTML='<div class="redser-goal-grid">'+[['review','🎯',l.review],['child','📚',l.child],['explore','🔎',l.explore]].map(([id,ico,label])=>'<button class="redser-choice '+(goal===id?'selected':'')+'" data-goal="'+id+'"><span>'+ico+'</span>'+label+'</button>').join('')+'</div><div class="redser-note">'+l.note+'</div><div class="redser-onboard-actions"><button class="secondary" id="redserOnBack">← '+(chosen==='us'?'Back':chosen==='de'?'Zurück':'Назад')+'</button><button id="redserOnFinish">'+l.save+' →</button></div>';
    host.querySelectorAll('[data-goal]').forEach(b=>b.onclick=()=>{goal=b.dataset.goal;paint();});
    host.querySelector('#redserOnBack').onclick=()=>{step=1;paint();};
    host.querySelector('#redserOnFinish').onclick=()=>{localStorage.setItem('redserRegion',chosen);localStorage.setItem('redserGoal',goal);localStorage.setItem('redserOnboardingDone','1');location.reload();};
   }
  }
  paint();
 }
 if(cfg.id!=='ru'){['engBuy','bioBuy','phyBuy','geoBuy'].forEach(id=>{const b=document.getElementById(id);if(b&&b.closest('.shopitem'))b.closest('.shopitem').style.display='none';});}
 applyLocale();
 const last=localStorage.getItem('redserLastVisit');
 const today=dateKey();
 if(last&&last!==today){const a=new Date(last+'T12:00:00'),b=new Date(today+'T12:00:00'),days=Math.round((b-a)/86400000);if(days>=3)setTimeout(()=>{if(typeof toast==='function')toast(t['Давно не виделись! Возвращайся к занятиям — твоя серия ждёт продолжения.']||'Давно не виделись! Возвращайся к занятиям.');try{if('Notification'in window&&Notification.permission==='granted')new Notification('RED SER',{body:t['Давно не виделись! Возвращайся к занятиям — твоя серия ждёт продолжения.']||'Пора вернуться к занятиям!'});}catch(e){}},1200);}
 localStorage.setItem('redserLastVisit',today);
 const goal=localStorage.getItem('redserGoal')||'review';
 const welcome=document.querySelector('.welcome');
 if(welcome&&goal!=='review'){const h=welcome.querySelector('h1'),p=welcome.querySelector('p');if(h&&p){if(goal==='child'){h.textContent=cfg.lang==='en'?'Learn together. Grow together!':cfg.lang==='de'?'Gemeinsam lernen. Gemeinsam wachsen!':'Учитесь вместе. Растите вместе!';p.textContent=cfg.lang==='en'?'A friendly place to support a child’s learning.':cfg.lang==='de'?'Ein freundlicher Ort, um ein Kind beim Lernen zu unterstützen.':'Удобное место, чтобы помогать ребёнку учиться.';}else{h.textContent=cfg.lang==='en'?'Discover RED SER!':cfg.lang==='de'?'Entdecke RED SER!':'Открой RED SER!';p.textContent=cfg.lang==='en'?'Explore lessons, subjects and challenges.':cfg.lang==='de'?'Entdecke Fächer, Themen und Aufgaben.':'Исследуй предметы, темы и задания.';}}}
 if(localStorage.getItem('redserOnboardingDone')!=='1')showOnboarding();
};
})();