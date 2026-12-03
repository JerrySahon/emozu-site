(() => {
  const panel = document.querySelector("[data-crypto]");
  if (!panel) return;

  const find = (selector) => panel.querySelector(selector);
  const network = find("[data-crypto-network]");
  const amount = find("[data-crypto-usd]");
  const recipient = find("[data-crypto-recipient]");
  const qr = find("[data-crypto-qr-view]");
  const addressText = find("[data-crypto-address]");
  const note = find("#crypto-price-note");
  const retry = find("[data-crypto-retry]");
  const status = find("[data-crypto-status]");
  const trust = find("[data-crypto-trust]");
  const metamask = find("[data-crypto-metamask]");
  const bitcoin = find("[data-crypto-bitcoin]");
  const tronlink = find("[data-crypto-tronlink]");
  const usdtEthereum = "0xdAC17F958D2ee523a2206206994597C13D831ec7";
  const usdtTron = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
  const networks = {
    tron: { label: "Tron (TRC20)", coin: "USDT", asset: "c195_t" + usdtTron, explorer: "https://tronscan.org/#/address/" },
    ethereum: { label: "Ethereum (ERC20)", coin: "USDT", asset: "c60_t" + usdtEthereum, explorer: "https://etherscan.io/address/" },
    bitcoin: { label: "Bitcoin (BTC)", coin: "BTC", asset: "c0", explorer: "https://mempool.space/address/" },
  };
  const templates = new Map([...panel.querySelectorAll("[data-crypto-qr]")]
    .map((template) => [template.dataset.cryptoQr, template]));
  const priceUrl = "https://api.coinbase.com/v2/prices/BTC-USD/spot";
  const quoteLifetime = 2 * 60 * 1000;
  let btcRate = 0;
  let quoteTimer;
  let priceState = "idle";
  let copyValues;

  function update() {
    const cents = Math.round(amount.valueAsNumber * 100);
    const validAmount = amount.validity.valid && Number.isSafeInteger(cents);
    const bitcoinSelected = network.value === "bitcoin";
    const template = templates.get(network.value);
    let message = "Minimum $10 · Network fees are extra";

    retry.hidden = !bitcoinSelected || !["failed", "expired"].includes(priceState);
    amount.setAttribute("aria-invalid", String(!validAmount));
    if (!validAmount) {
      message = "Enter at least $10, with up to two decimal places";
    } else if (bitcoinSelected) {
      message = {
        loading: "Getting the BTC price…",
        failed: "BTC price unavailable. Try refreshing the price",
        expired: "Refresh the BTC price to continue",
        ready: "BTC amount is estimated at the current spot price · Fees are extra",
      }[priceState] || message;
    }
    if (note.textContent !== message) note.textContent = message;

    copyValues = null;
    recipient.hidden = true;
    if (!validAmount || !template || (bitcoinSelected && !btcRate)) return;

    const details = networks[network.value];
    const address = template.dataset.address;
    const sendAmount = bitcoinSelected
      ? (Math.ceil(cents * 1_000_000 / btcRate) / 100_000_000).toFixed(8)
      : (cents / 100).toFixed(2);
    copyValues = { address, amount: sendAmount };
    recipient.hidden = false;
    if (qr.dataset.network !== network.value) {
      qr.replaceChildren(template.content.cloneNode(true));
      qr.dataset.network = network.value;
    }
    addressText.textContent = address;
    find("[data-crypto-total]").textContent = sendAmount + " " + details.coin;
    find("[data-crypto-network-label]").textContent = details.label + " only";
    find("[data-crypto-explorer]").href = details.explorer + address;

    trust.href = "trust://send?" + new URLSearchParams({ asset: details.asset, address, amount: sendAmount });

    metamask.hidden = network.value !== "ethereum";
    if (!metamask.hidden) {
      const tokenUnits = BigInt(cents) * 10_000n;
      metamask.href = "https://link.metamask.io/send/" + usdtEthereum + "@1/transfer?"
        + new URLSearchParams({ address, uint256: tokenUnits.toString() });
    }

    bitcoin.hidden = !bitcoinSelected;
    if (!bitcoin.hidden) {
      bitcoin.href = "bitcoin:" + address + "?" + new URLSearchParams({ amount: sendAmount, label: "Emozu" });
    }

    tronlink.hidden = network.value !== "tron";
    if (!tronlink.hidden) {
      const action = { action: "open", protocol: "TronLink", version: "1.0" };
      tronlink.href = "tronlinkoutside://pull.activity?param=" + encodeURIComponent(JSON.stringify(action));
    }
  }

  async function refreshBtcPrice() {
    if (priceState === "loading") return;
    clearTimeout(quoteTimer);
    priceState = "loading";
    btcRate = 0;
    update();
    try {
      const response = await fetch(priceUrl, {
        cache: "no-store",
        credentials: "omit",
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error("BTC price unavailable");
      const { data } = await response.json();
      const rate = Number(data?.amount);
      if (data?.currency !== "USD" || !Number.isFinite(rate) || rate <= 0) {
        throw new Error("Invalid BTC price");
      }
      btcRate = rate;
      priceState = "ready";
      quoteTimer = setTimeout(() => {
        btcRate = 0;
        priceState = "expired";
        status.textContent = "";
        update();
      }, quoteLifetime);
    } catch {
      priceState = "failed";
    }
    update();
  }

  network.addEventListener("change", () => {
    status.textContent = "";
    if (network.value === "bitcoin" && !btcRate) refreshBtcPrice();
    else update();
  });
  amount.addEventListener("input", () => {
    status.textContent = "";
    update();
  });
  retry.addEventListener("click", refreshBtcPrice);
  panel.querySelectorAll("[data-crypto-copy]").forEach((button) => {
    button.addEventListener("click", async () => {
      const field = button.dataset.cryptoCopy;
      const value = copyValues?.[field];
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        if (copyValues?.[field] === value) status.textContent = field === "address" ? "Address copied" : "Amount copied";
      } catch {
        status.textContent = "Select the address or amount to copy it manually";
      }
    });
  });
  panel.hidden = false;
})();
