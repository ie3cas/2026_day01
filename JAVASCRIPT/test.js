const scoreElement = document.querySelector("#score");
const timeElement = document.querySelector("#time");
const messageElement = document.querySelector("#message");
const startButton = document.querySelector("#start-button");
const holes = Array.from(document.querySelectorAll(".hole"));

const gameDuration = 30;
const moleIntervalDuration = 750;

let score = 0;
let timeLeft = gameDuration;
let currentMoleIndex = -1;
let moleIntervalId;
let timerIntervalId;
let isPlaying = false;

function hideMole() {
    holes.forEach((hole) => {
        hole.classList.remove("active");
    });
    currentMoleIndex = -1;
}

function showMole() {
    hideMole();
    currentMoleIndex = Math.floor(Math.random() * holes.length);
    holes[currentMoleIndex].classList.add("active");
}

function endGame() {
    isPlaying = false;
    window.clearInterval(moleIntervalId);
    window.clearInterval(timerIntervalId);
    hideMole();
    startButton.disabled = false;
    startButton.textContent = "다시 시작";
    messageElement.textContent = `게임 종료! 최종 점수는 ${score}점입니다.`;
}

function startGame() {
    if (isPlaying) {
        return;
    }

    score = 0;
    timeLeft = gameDuration;
    isPlaying = true;
    scoreElement.textContent = score;
    timeElement.textContent = timeLeft;
    messageElement.textContent = "두더지를 잡아보세요!";
    startButton.disabled = true;
    startButton.textContent = "게임 중";

    showMole();
    moleIntervalId = window.setInterval(showMole, moleIntervalDuration);
    timerIntervalId = window.setInterval(() => {
        timeLeft -= 1;
        timeElement.textContent = timeLeft;

        if (timeLeft <= 0) {
            endGame();
        }
    }, 1000);
}

holes.forEach((hole, index) => {
    hole.addEventListener("click", () => {
        if (!isPlaying || index !== currentMoleIndex) {
            return;
        }

        score += 1;
        scoreElement.textContent = score;
        messageElement.textContent = "잘했어요! 계속 잡아보세요.";
        hideMole();
    });
});

startButton.addEventListener("click", startGame);
