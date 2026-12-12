// 릴에서 무작위로 뽑을 그림 목록입니다.
const symbols = ["🍒", "🍋", "🔔", "💎", "7️⃣"];
// 그림을 키로, 세 그림이 모두 같을 때의 당첨 배수를 값으로 저장합니다.
const payouts = new Map([
    ["🍒", 3], // 체리 3개는 베팅액의 3배를 지급합니다.
    ["🍋", 4], // 레몬 3개는 베팅액의 4배를 지급합니다.
    ["🔔", 6], // 종 3개는 베팅액의 6배를 지급합니다.
    ["💎", 10], // 다이아몬드 3개는 베팅액의 10배를 지급합니다.
    ["7️⃣", 20], // 숫자 7 세 개는 베팅액의 20배를 지급합니다.
]);
const startingCredits = 1000; // 새 게임을 시작하거나 충전할 때 받는 코인 수입니다.
const minimumBet = 10; // 한 번 회전할 때 걸 수 있는 최소 코인입니다.
const betStep = 10; // 베팅 조절 버튼을 한 번 누를 때 바뀌는 코인 수입니다.

// 아래 요소들을 HTML에서 찾아 자바스크립트로 조작할 수 있도록 변수에 담습니다.
const creditsElement = document.querySelector("#credits"); // 현재 코인 숫자를 표시합니다.
const betElement = document.querySelector("#bet-amount"); // 현재 베팅액을 표시합니다.
const resultElement = document.querySelector("#result"); // 회전 중 안내나 당첨 결과를 표시합니다.
const spinButton = document.querySelector("#spin-button"); // 슬롯 회전 버튼입니다.
const decreaseBetButton = document.querySelector("#decrease-bet"); // 베팅액 감소 버튼입니다.
const increaseBetButton = document.querySelector("#increase-bet"); // 베팅액 증가 버튼입니다.
const rechargeButton = document.querySelector("#recharge-button"); // 코인이 부족할 때 충전 버튼입니다.
const reels = [1, 2, 3].map((number) => document.querySelector(`#reel-${number}`)); // 화면의 릴 3개를 배열로 가져옵니다.

let credits = startingCredits; // 게임을 처음 열었을 때 보유 코인을 1,000으로 설정합니다.
let bet = 50; // 게임을 처음 열었을 때 베팅액을 50으로 설정합니다.
let isSpinning = false; // 현재 릴이 회전 중인지 기록하여 중복 회전을 막습니다.
let spinIntervalId; // 회전 중 그림을 바꾸는 타이머를 나중에 멈출 수 있도록 저장합니다.

// 릴에 표시할 그림 하나를 무작위로 골라 반환합니다.
function randomSymbol() {
    return symbols[Math.floor(Math.random() * symbols.length)]; // 0부터 그림 개수 사이의 임의 인덱스로 그림을 선택합니다.
}

// 코인과 베팅액을 화면에 반영하고, 현재 상태에 맞춰 버튼을 켜거나 끕니다.
function updateDisplay() {
    creditsElement.textContent = credits.toLocaleString("ko-KR"); // 코인을 한국어 숫자 형식(예: 1,000)으로 보여줍니다.
    betElement.textContent = bet.toLocaleString("ko-KR"); // 베팅액도 읽기 쉬운 숫자 형식으로 보여줍니다.
    decreaseBetButton.disabled = isSpinning || bet <= minimumBet; // 회전 중이거나 최소 베팅액이면 감소 버튼을 비활성화합니다.
    increaseBetButton.disabled = isSpinning || bet + betStep > credits; // 회전 중이거나 다음 베팅액이 보유 코인보다 크면 증가를 막습니다.
    spinButton.disabled = isSpinning || credits < minimumBet; // 회전 중이거나 최소 베팅 코인이 없으면 스핀을 막습니다.
    rechargeButton.hidden = credits >= minimumBet || isSpinning; // 코인이 부족하고 회전 중이 아닐 때만 충전 버튼을 보여줍니다.
}

// 릴 회전이 끝난 뒤 최종 그림을 표시하고 당첨 여부를 계산합니다.
function finishSpin(finalSymbols, spinBet) {
    window.clearInterval(spinIntervalId); // 회전 중 그림을 바꾸던 반복 타이머를 멈춥니다.
    reels.forEach((reel, index) => { // 릴 3개를 하나씩 확인합니다.
        reel.classList.remove("spinning"); // 릴에 적용했던 회전 애니메이션 스타일을 제거합니다.
        reel.textContent = finalSymbols[index]; // 각 릴에 최종 결과 그림을 표시합니다.
    });

    const allMatch = finalSymbols.every((symbol) => symbol === finalSymbols[0]); // 세 그림이 모두 첫 번째 그림과 같은지 확인합니다.
    const matchingPair = new Set(finalSymbols).size === 2; // 그림 종류가 2개라면 세 그림 중 정확히 2개가 일치합니다.
    let multiplier = 0; // 당첨되지 않은 경우를 기본값 0배로 설정합니다.

    if (allMatch) { // 세 그림이 모두 같으면,
        multiplier = payouts.get(finalSymbols[0]); // 해당 그림에 정해진 당첨 배수를 가져옵니다.
    } else if (matchingPair) { // 세 그림이 모두 같지는 않지만 두 그림이 같으면,
        multiplier = 2; // 베팅액의 2배를 당첨 배수로 설정합니다.
    }

    isSpinning = false; // 회전이 끝났으므로 다시 게임 조작이 가능하도록 상태를 바꿉니다.
    resultElement.classList.remove("win"); // 이전 회전의 당첨 강조 효과를 먼저 지웁니다.
    if (multiplier > 0) { // 당첨 배수가 0보다 크면 당첨 처리합니다.
        const winnings = spinBet * multiplier; // 실제로 지급할 코인 수를 베팅액과 배수로 계산합니다.
        credits += winnings; // 당첨 코인을 현재 보유 코인에 더합니다.
        resultElement.textContent = `당첨! ${winnings.toLocaleString("ko-KR")} 코인을 받았어요 (${multiplier}배)`; // 당첨 코인과 배수를 안내합니다.
        resultElement.classList.add("win"); // 결과 문구에 당첨 강조 스타일을 적용합니다.
    } else { // 당첨 조합이 아니면,
        resultElement.textContent = "아쉽네요! 다음 스핀에 도전해 보세요."; // 아쉽다는 안내 문구를 표시합니다.
    }
    if (credits >= minimumBet) { // 베팅 가능한 코인이 남아 있을 때,
        bet = Math.min(bet, credits); // 현재 베팅액이 보유 코인보다 크지 않도록 맞춥니다.
    }
    updateDisplay(); // 계산이 끝난 코인과 버튼 상태를 화면에 반영합니다.
}

// 베팅액을 차감하고 회전 효과를 시작한 뒤, 일정 시간이 지나면 결과를 정산합니다.
function spin() {
    if (isSpinning || credits < minimumBet) { // 이미 회전 중이거나 베팅할 코인이 부족하면,
        return; // 아무 작업도 하지 않고 함수를 끝냅니다.
    }

    const spinBet = Math.min(bet, credits); // 보유 코인보다 큰 금액은 걸 수 없도록 이번 베팅액을 정합니다.
    credits -= spinBet; // 회전이 시작될 때 베팅액을 보유 코인에서 차감합니다.
    isSpinning = true; // 중복으로 회전하지 못하도록 회전 상태로 바꿉니다.
    resultElement.classList.remove("win"); // 이전 당첨 강조 효과를 제거합니다.
    resultElement.textContent = "릴이 돌아가고 있어요..."; // 회전 중임을 안내합니다.
    reels.forEach((reel) => reel.classList.add("spinning")); // 세 릴에 회전 애니메이션 스타일을 적용합니다.
    updateDisplay(); // 차감된 코인과 비활성화된 버튼을 화면에 반영합니다.

    spinIntervalId = window.setInterval(() => { // 일정한 간격으로 릴의 그림을 바꿉니다.
        reels.forEach((reel) => { // 세 릴을 하나씩 순회합니다.
            reel.textContent = randomSymbol(); // 각 릴에 무작위 그림을 표시해 회전처럼 보이게 합니다.
        });
    }, 90); // 그림을 90밀리초마다 바꿉니다.

    window.setTimeout(() => { // 회전 애니메이션을 보여준 뒤 최종 결과를 결정합니다.
        finishSpin([randomSymbol(), randomSymbol(), randomSymbol()], spinBet); // 무작위 그림 3개와 베팅액을 정산 함수에 전달합니다.
    }, 1200); // 회전 효과가 1,200밀리초 지난 뒤 결과를 표시합니다.
}

decreaseBetButton.addEventListener("click", () => { // 베팅 감소 버튼을 눌렀을 때 실행합니다.
    if (!isSpinning) { // 릴이 회전 중이 아닐 때만 베팅액을 바꿉니다.
        bet = Math.max(minimumBet, bet - betStep); // 베팅액을 10 줄이되 최소 10보다 낮아지지 않게 합니다.
        updateDisplay(); // 변경된 베팅액과 버튼 상태를 화면에 반영합니다.
    }
});

increaseBetButton.addEventListener("click", () => { // 베팅 증가 버튼을 눌렀을 때 실행합니다.
    if (!isSpinning && bet + betStep <= credits) { // 회전 중이 아니고 증가 후 베팅액이 보유 코인 이내이면,
        bet += betStep; // 베팅액을 10 올립니다.
        updateDisplay(); // 변경된 베팅액과 버튼 상태를 화면에 반영합니다.
    }
});

spinButton.addEventListener("click", spin); // 스핀 버튼을 클릭하면 spin 함수를 실행합니다.

rechargeButton.addEventListener("click", () => { // 코인 충전 버튼을 눌렀을 때 실행합니다.
    if (!isSpinning && credits < minimumBet) { // 회전 중이 아니며 베팅할 코인이 부족할 때만 충전합니다.
        credits = startingCredits; // 보유 코인을 시작 코인 수인 1,000으로 되돌립니다.
        bet = 50; // 충전 후 베팅액도 기본값 50으로 설정합니다.
        resultElement.textContent = "코인을 충전했어요. 다시 행운을 시험해 보세요!"; // 충전 완료 안내를 표시합니다.
        updateDisplay(); // 충전된 코인과 버튼 상태를 화면에 반영합니다.
    }
});

updateDisplay(); // 페이지가 열리자마자 초기 코인과 베팅액을 화면에 표시합니다.
