start_button = document.getElementById("start");
start_button.onclick = Start;
start_screen = document.getElementById("StartScreen");
study_screen = document.getElementById("StudyScreen");
question_box = document.getElementById("QuestionBox");
Started = false;
async function SortCardsInital(){
    file = await fetch("Daily_Cards.JSON");
    data = await file.json();
    Cards = await data.cards;
    Chances = Cards.map(ScoreCardObjectInital); 
    for(let i=0; i < Cards.length; i++){
        card = Cards[i];
        chance = Chances[i];
        sessionStorage.setItem(i, JSON.stringify({card, chance}));
    }
    
    sessionStorage.setItem("Chances", JSON.stringify(Chances));
    return {Cards, Chances};
}
const init_promise = SortCardsInital();

async function Start(){
    Started = true;
    start_screen.style.display = "none";
    study_screen.style.display = "flex";
    await init_promise;
    Study();
}

function BackToStart(){
    Started = false;
    start_screen.style.display = "flex";
    study_screen.style.display = "none";
}

document.addEventListener("keydown", function (event) {
    if (Started == false){
        if (event.code == "Space" || event.code == "Enter") {
            Start();
        }
    }
    else{
        if (event.code == "Escape"){
            BackToStart();
        }
    }
});



async function Study(){
    Chances = JSON.parse(sessionStorage.getItem("Chances"));
    index = ReturnIndexOfWeightedListRandomly(Chances);
    if (index == -1){
        question_box.innerHTML = "Done";
        return;
    }
    Card = JSON.parse(sessionStorage.getItem(index));
    RenderCard(Cards[index],index);


}
function Flashcard(Card, Index){
    Prompt = Card.prompt;
    Answer = Card.answer;
    question_box.innerHTML = `
        <button id="question">
            <h2>` + Prompt + `</h2>
            </button>
            <button id="Show Answer" class="Difficulty"><p>Reveal Answer</p></button>
            <br>
        </div>`;
        document.getElementById("Show Answer").onclick = function(){ShowAnswer(Card, Index)};
}

function ShowAnswer(Card, Index){
            question_box.innerHTML = `
            <button id="question">
                <h2>` + Answer + `</h2>
                </button>
                 <button id="Right" class="MCQ"><p>Got it Right</p></button>
                <br>
                <button id="Wrong" class="MCQ"><p>Got it Wrong</p></button>
                <br>
            </div>`;
            document.getElementById("Right").onclick = function(){Answered(Card, Index, Card.type, true)};
            document.getElementById("Wrong").onclick = function(){Answered(Card, Index, Card.type, false);}
}   
function NextCard(Card,Index){
    Card.repsSinceLast++;
    NewChance = ScoreCardObject(Card);
    Chances = JSON.parse(sessionStorage.getItem("Chances"));
    Chances[Index] = NewChance;
    sessionStorage.setItem(Index, JSON.stringify(Card));
    sessionStorage.setItem("Chances", JSON.stringify(Chances));
    Study();
}

function Answered(Card, Index, Type, correct){
    if (correct){
        Card.success++;
        Card.failures = Math.floor(Card.failures/2);
    } else{
        Card.failures++;
        Card.success = Math.floor(Card.success/2);
    }
    if(Type == "flashcard"){      
                question_box.innerHTML = `
            <button id="question">
                <h2>` + Answer + `</h2>
                </button>
                <button id="Again" class="Difficulty"><p>Again</p></button>
                <br>
                <button id="Hard" class="Difficulty"><p>Hard</p></button>
                <br>
                <button id="Good" class="Difficulty"><p>Good</p></button>
                <br>
                <button id="Easy" class="Difficulty"><p>Easy</p></button>
            </div>`;

            document.getElementById("Again").onclick = function(){
                Card.lastRating = 4;
                NextCard(Card, Index);
            }
            document.getElementById("Hard").onclick = function(){
                Card.lastRating = 3;
                NextCard(Card, Index);
            }
            document.getElementById("Good").onclick = function(){
                Card.lastRating = 2;
                NextCard(Card, Index);
            }
            document.getElementById("Easy").onclick = function(){
                Card.lastRating = 1;
                NextCard(Card, Index);
            }
    
    
    }
    else if(Type == "multiple-choice"){
        console.log("");
    }
}

function RenderCard(Card, Index){
    type = Card.type;
    console.log(Card);
    if(type == "flashcard"){
        Flashcard(Card, Index);
    }
    else if(type == "multiple-choice"){
        console.log("Error")
        Study();
    }
}


function max (a,b){
    return Math.max(a,b);
}

function ReturnIndexOfWeightedListRandomly(List){
    done = true;
    console.log(List);
    TotalChance = 0;
    for (let i = 0; i < List.length; i++) {
        const element = List[i];
        if(element > 0){
            done = false;
            TotalChance += element;
        }
        }
    if (done){
        return -1;
    }

    weight_index = Math.random()*TotalChance;
    
        console.log(weight_index);
    for (let j = 0; j < List.length; j++) {
        console.log(weight_index);
        weight_index -= List[j];
        if (weight_index < 0 || weight_index === 0) {
            return j;
        }
        }
    
    return 0;
}

function min (a,b){
    return Math.min(a,b);
}


function clamp (x, a,b){
    y = Math.max(a,x);
    y = Math.min(y,b);
    return y;
}



function Score_and_Chance(Subject, Mastery, Difficulty, Stability, Urgency, ExamUrgency, ExamTime, Success, Failures, RepsSinceLast, LastRating){
    // we need to add a way to incoperate past rating for now Total rating will just equal last raitng Divded by 2 Origonaly Hardest was 4 Easiest Was 1 then divide all by 2 then we take that and raise it to the pwoer of 1.25 as a replacment for building mvp but we need proper seperate alogorithim i think for now we will save all ratings and logs and let gemini use it to change other variahles like difficilty and stuff
    TotalRating = (LastRating/2) ** 1.25
    // add rating history later
    HistoryBonusWeight = 2;
    HoursRemaning = -1
    if (ExamTime != null){
        Exam_ms = new Date(ExamTime).getTime();
        HoursRemaning = Math.ceil((Exam_ms-Date.now())/3600000);
    }
    if (HoursRemaning >= 0 && HoursRemaning < 24){
        AddedExamUrgency = max(1.25**(24-HoursRemaning),5) + 1.05**(24-HoursRemaning);
    }
    else {
        AddedExamUrgency = 1
    }
    MasteryRating = clamp((1.01-Mastery)**1.25, 0.05, 2);
    StabilityRating = clamp((1.1-Stability)**2, 0.05, 2);
    TotalUrgency = max(0.15,Urgency) * max(0.5, ExamUrgency/3) * MasteryRating + StabilityRating ** 4;
    if (Subject == "0470"){
        Now = new Date();
        // History Bonus
        HistoryBonus = false;
        Day = Now.getDay();
        Hour = Now.getHours();
        if ((Day == 5 || Day == 6) || (Day == 4 && Hour >= 14) || (Day == 0 && Hour <= 8)){
            HistoryBonus = true;
        }
        if (HistoryBonus){
            TotalUrgency *= HistoryBonusWeight;
        }
    }
    Struggle = Failures // placeholder until smarter algorithim
    Importance = clamp(Urgency * MasteryRating * StabilityRating * (1-Difficulty) * TotalRating, 0.5, 2);
    Solid = ((StabilityRating**1.5)+min(Success/3,3))/(max(1,Failures)*TotalRating);
    HighestFactor = max(max(max(max(MasteryRating, StabilityRating), max(TotalUrgency, ExamUrgency)), max(AddedExamUrgency, Urgency), max(Importance,Solid)), RepsSinceLast/5);
    Score = clamp((Importance*TotalUrgency+(MasteryRating*Struggle/3)*HighestFactor**2), 0.1, 3);
    Chance = Score * ((RepsSinceLast+1)* max(min(Failures,2),0.2))/ (Solid+min(Success,3));
    Chance = Chance**(1/3.5)-.1;
    Chance += AddedExamUrgency/5
    return {Score, Chance};
}
Cards = [];

function ScoreCardObjectInital(card){
    score_chance = Score_and_Chance(card.subject, card.mastery, card.difficulty, card.stability, card.urgency, card.examUrgency, card.examTime, card.success, card.failures, card.repsSinceLast, card.lastRating);

    return max(score_chance.Chance, 0.2);
}

function ScoreCardObject(card){
    score_chance = Score_and_Chance(card.subject, card.mastery, card.difficulty, card.stability, card.urgency, card.examUrgency, card.examTime, card.success, card.failures, card.repsSinceLast, card.lastRating);

    chance = score_chance.Chance;
    score = score_chance.Score;

    if (chance < 0.25 || (card.success > 5 && score < 1)){
        return 0;
    }
    return score_chance.Chance;
}

/*

Gemini made testing algorithim
function randBetween(minVal, maxVal) {
  return minVal + Math.random() * (maxVal - minVal);
}

function randInt(minInt, maxInt) {
  return Math.floor(randBetween(minInt, maxInt + 1));
}

function makeLogicalCard(profileType, nowMs = Date.now()) {
  const subjects = ["0620", "0625", "0610", "0470"];
  const subject = subjects[randInt(0, subjects.length - 1)];

  if (profileType === "urgent_weak") {
    // Low mastery/stability, high urgency, upcoming exam
    const mastery = Number(randBetween(0.05, 0.45).toFixed(2));
    const stability = Number(randBetween(0.05, 0.4).toFixed(2));
    const difficulty = Number(randBetween(0.5, 0.95).toFixed(2));
    const urgency = randInt(3, 5);
    const examUrgency = randInt(3, 5);
    const hoursAhead = randBetween(2, 23);
    return {
      id: `urgent-${randInt(100, 999)}`,
      subject,
      mastery,
      difficulty,
      stability,
      urgency,
      examUrgency,
      examTime: new Date(nowMs + hoursAhead * 3_600_000),
      success: randInt(0, 3),
      failures: randInt(1, 5),
      repsSinceLast: randInt(3, 15),
      lastRating: randInt(1, 2),
      ratingHistory: [1, 2, 1]
    };
  }

  if (profileType === "mastered_solid") {
    // High mastery/stability, low urgency, no imminent exam
    const mastery = Number(randBetween(0.82, 0.99).toFixed(2));
    const stability = Number(randBetween(0.75, 0.99).toFixed(2));
    const difficulty = Number(randBetween(0.15, 0.65).toFixed(2));
    const urgency = randInt(1, 3);
    const examUrgency = randInt(1, 2);
    return {
      id: `solid-${randInt(100, 999)}`,
      subject,
      mastery,
      difficulty,
      stability,
      urgency,
      examUrgency,
      examTime: Math.random() < 0.3 ? new Date(nowMs + randBetween(48, 240) * 3_600_000) : null,
      success: randInt(8, 25),
      failures: randInt(0, 1),
      repsSinceLast: randInt(5, 25),
      lastRating: randInt(3, 4),
      ratingHistory: [3, 4, 4]
    };
  }

  // "random_mixed": broad sweep of values
  const mastery = Number(Math.random().toFixed(2));
  const stability = Number(Math.random().toFixed(2));
  const difficulty = Number(Math.random().toFixed(2));
  const urgency = randInt(1, 5);
  const examUrgency = randInt(1, 5);
  const hasExam = Math.random() < 0.5;
  const examTime = hasExam ? new Date(nowMs + randBetween(-6, 120) * 3_600_000) : null;

  return {
    id: `rand-${randInt(100, 999)}`,
    subject,
    mastery,
    difficulty,
    stability,
    urgency,
    examUrgency,
    examTime,
    success: randInt(0, 20),
    failures: randInt(0, 6),
    repsSinceLast: randInt(0, 20),
    lastRating: randInt(1, 4),
    ratingHistory: [randInt(1, 4), randInt(1, 4)]
  };
}

function runStressCheck(count = 500) {
  const nowMs = Date.now();
  const stats = {
    urgent_weak: { count: 0, sumScore: 0, sumChance: 0 },
    mastered_solid: { count: 0, sumScore: 0, sumChance: 0 },
    random_mixed: { count: 0, sumScore: 0, sumChance: 0 }
  };

  let nanCount = 0;
  let zeroChanceCount = 0;
  let maxChanceSeen = 0;

  for (let i = 0; i < count; i++) {
    const type = i % 3 === 0 ? "urgent_weak" : i % 3 === 1 ? "mastered_solid" : "random_mixed";
    const c = makeLogicalCard(type, nowMs);
    const out = Score_and_Chance(
      c.subject,
      c.mastery,
      c.difficulty,
      c.stability,
      c.urgency,
      c.examUrgency,
      c.examTime,
      c.success,
      c.failures,
      c.repsSinceLast,
      c.lastRating,
      c.ratingHistory
    );

    if (Number.isNaN(out.Score) || Number.isNaN(out.Chance)) nanCount++;
    if (out.Chance === 0) zeroChanceCount++;
    if (out.Chance > maxChanceSeen) maxChanceSeen = out.Chance;

    stats[type].count++;
    stats[type].sumScore += out.Score;
    stats[type].sumChance += out.Chance;
  }

  console.log("=== STRESS CHECK SUMMARY ===");
  console.log({ totalRuns: count, nanCount, zeroChanceCount, maxChanceSeen: Number(maxChanceSeen.toFixed(3)) });

  const averages = {};
  for (const [key, s] of Object.entries(stats)) {
    averages[key] = {
      avgScore: Number((s.sumScore / s.count).toFixed(3)),
      avgChance: Number((s.sumChance / s.count).toFixed(3))
    };
  }
  console.table(averages);
}

runStressCheck(600);
*/