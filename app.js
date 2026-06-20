const form = document.querySelector("#calculatorForm");
const accountType = document.querySelector("#accountType");
const pair = document.querySelector("#pair");
const lots = document.querySelector("#lots");
const leverage = document.querySelector("#leverage");
const contractSize = document.querySelector("#contractSize");
const entryPrice = document.querySelector("#entryPrice");
const exitPrice = document.querySelector("#exitPrice");
const riskAmount = document.querySelector("#riskAmount");
const conversionRate = document.querySelector("#conversionRate");
const installState = document.querySelector("#installState");
const updateBanner = document.querySelector("#updateBanner");
const reloadAppButton = document.querySelector("#reloadAppButton");

const marginResult = document.querySelector("#marginResult");
const marginUnit = document.querySelector("#marginUnit");
const profitResult = document.querySelector("#profitResult");
const pipsResult = document.querySelector("#pipsResult");
const pipValueResult = document.querySelector("#pipValueResult");
const riskLotResult = document.querySelector("#riskLotResult");

const STORAGE_KEY = "xm-calculator:last-calculation:v1";
const fields = {
  accountType,
  pair,
  lots,
  leverage,
  contractSize,
  entryPrice,
  exitPrice,
  riskAmount,
  conversionRate,
};

const formatNumber = new Intl.NumberFormat("ja-JP", {
  maximumFractionDigits: 2,
});

const formatPrecise = new Intl.NumberFormat("ja-JP", {
  maximumFractionDigits: 5,
});

function valueOf(input) {
  const value = Number(input.value);
  return Number.isFinite(value) ? value : 0;
}

function selectedPair() {
  const option = pair.selectedOptions[0];
  return {
    base: option.dataset.base || "基軸通貨",
    quote: option.dataset.quote || "決済通貨",
    pip: Number(option.dataset.pip || 0.0001),
  };
}

function syncContractSize() {
  if (accountType.value === "standard") {
    contractSize.value = 100000;
    contractSize.disabled = true;
    return;
  }

  if (accountType.value === "micro") {
    contractSize.value = 1000;
    contractSize.disabled = true;
    return;
  }

  contractSize.disabled = false;
}

function setMode(mode) {
  const nextMode = ["margin", "profit", "risk"].includes(mode) ? mode : "margin";

  document.querySelectorAll(".segment").forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === nextMode);
  });
  form.classList.remove("mode-margin", "mode-profit", "mode-risk");
  form.classList.add(`mode-${nextMode}`);
}

function calculate() {
  const currentPair = selectedPair();
  const lotValue = valueOf(lots);
  const leverageValue = valueOf(leverage);
  const contractValue = valueOf(contractSize);
  const entryValue = valueOf(entryPrice);
  const exitValue = valueOf(exitPrice);
  const riskValue = valueOf(riskAmount);
  const conversionValue = valueOf(conversionRate) || 1;
  const pipSize = currentPair.pip || 0.0001;

  const margin = leverageValue > 0 ? (lotValue * contractValue) / leverageValue : 0;
  const pips = pipSize > 0 ? (exitValue - entryValue) / pipSize : 0;
  const pipValue = lotValue * contractValue * pipSize;
  const profit = pips * pipValue * conversionValue;
  const riskLots =
    Math.abs(pips) > 0 && contractValue > 0 && pipSize > 0
      ? riskValue / (Math.abs(pips) * contractValue * pipSize * conversionValue)
      : 0;

  marginResult.textContent = formatNumber.format(margin);
  marginUnit.textContent = currentPair.base;
  profitResult.textContent = `${formatNumber.format(profit)} ${currentPair.quote}`;
  pipsResult.textContent = `${formatPrecise.format(pips)} pips`;
  pipValueResult.textContent = `${formatPrecise.format(pipValue * conversionValue)} ${
    currentPair.quote
  }`;
  riskLotResult.textContent = `${formatPrecise.format(riskLots)} lot`;

}

function syncPairDefaults() {
  const currentPair = selectedPair();
  if (currentPair.pip === 0.01) {
    entryPrice.value = "155.000";
    exitPrice.value = "155.100";
  } else if (pair.value === "XAUUSD") {
    entryPrice.value = "2350.00";
    exitPrice.value = "2351.00";
  } else {
    entryPrice.value = "1.08500";
    exitPrice.value = "1.08600";
  }
}

function selectedMode() {
  return document.querySelector(".segment.active")?.dataset.mode || "margin";
}

function saveLastCalculation() {
  try {
    const values = Object.fromEntries(
      Object.entries(fields).map(([key, field]) => [key, field.value])
    );

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        savedAt: new Date().toISOString(),
        mode: selectedMode(),
        values,
      })
    );
  } catch {
    installState.textContent = "端末保存なし";
  }
}

function restoreLastCalculation() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");

    if (!saved?.values) {
      return;
    }

    Object.entries(fields).forEach(([key, field]) => {
      if (Object.prototype.hasOwnProperty.call(saved.values, key)) {
        field.value = saved.values[key];
      }
    });

    setMode(saved.mode);
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
}

document.querySelectorAll(".segment").forEach((button) => {
  button.addEventListener("click", () => {
    setMode(button.dataset.mode);
    saveLastCalculation();
  });
});

accountType.addEventListener("change", () => {
  syncContractSize();
  calculate();
  saveLastCalculation();
});

pair.addEventListener("change", () => {
  syncPairDefaults();
  calculate();
  saveLastCalculation();
});

form.addEventListener("input", () => {
  calculate();
  saveLastCalculation();
});
form.addEventListener("change", () => {
  calculate();
  saveLastCalculation();
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      const registration = await navigator.serviceWorker.register("./sw.js", {
        updateViaCache: "none",
      });
      installState.textContent = "オフライン対応";

      if (registration.waiting) {
        showUpdate(registration.waiting);
      }

      registration.addEventListener("updatefound", () => {
        const newWorker = registration.installing;

        newWorker?.addEventListener("statechange", () => {
          if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
            showUpdate(newWorker);
          }
        });
      });

      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
          registration.update();
        }
      });
    } catch {
      installState.textContent = "ブラウザ対応";
    }
  });

  let isRefreshing = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (isRefreshing) {
      return;
    }

    isRefreshing = true;
    window.location.reload();
  });
}

function showUpdate(worker) {
  installState.textContent = "更新あり";
  updateBanner.hidden = false;
  reloadAppButton.onclick = () => {
    updateBanner.hidden = true;
    worker.postMessage({ type: "SKIP_WAITING" });
  };
}

restoreLastCalculation();
syncContractSize();
calculate();
saveLastCalculation();
