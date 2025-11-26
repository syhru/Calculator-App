/**
 * ==========================================
 * CALCULATOR APP LOGIC
 * Menggunakan konsep State Management sederhana
 * ==========================================
 */

// 1. STATE (MEMORI KALKULATOR)
// Object ini menyimpan semua data sementara yang dibutuhkan kalkulator.
const calculator = {
  displayValue: "0", // Angka yang sedang tampil di layar utama
  firstOperand: null, // Angka pertama yang disimpan sebelum operasi
  waitingForSecondOperand: false, // Boolean: Apakah kita sedang menunggu input angka kedua?
  operator: null, // Operator matematika yang aktif (+, -, *, /)
};

// 2. VIEW UPDATER (SINKRONISASI TAMPILAN)
// Mengambil nilai dari state 'displayValue' dan menampilkannya ke layar HTML.
function updateDisplay() {
  const display = document.querySelector(".calculator-display");
  display.value = calculator.displayValue;
}

/**
 * Mengatur tampilan layar history (kecil) di atas.
 * Termasuk logika untuk mereset animasi CSS agar bisa dipicu ulang.
 * * @param {string} text - Teks yang akan ditampilkan
 * @param {boolean} shouldAnimate - Apakah perlu menjalankan animasi slide-up?
 */
function updateHistory(text, shouldAnimate = false) {
  const historyScreen = document.querySelector(".calculator-history");
  historyScreen.innerText = text;

  // Hapus kelas animasi lama (reset state animasi)
  historyScreen.classList.remove("animate-history");

  if (shouldAnimate && text !== "") {
    // TRICK: Sembunyikan elemen sejenak (opacity 0) sebelum animasi dimulai
    // agar transisi teks terlihat mulus dan tidak "berkedip".
    historyScreen.style.opacity = "0";

    // Gunakan setTimeout super singkat untuk memicu ulang render CSS
    setTimeout(() => {
      historyScreen.style.opacity = ""; // Kembalikan ke kontrol CSS
      historyScreen.classList.add("animate-history"); // Jalankan animasi
    }, 10);
  } else {
    // Pastikan elemen tetap terlihat jika tidak dalam mode animasi
    historyScreen.style.opacity = "1";
  }
}

// 3. INPUT HANDLERS (LOGIKA INPUT)

// Menangani input angka (0-9)
function inputDigit(digit) {
  const { displayValue, waitingForSecondOperand } = calculator;

  // Jika statusnya 'waiting', berarti user baru saja menekan operator.
  // Maka angka baru akan menggantikan angka lama di layar.
  if (waitingForSecondOperand === true) {
    calculator.displayValue = digit;
    calculator.waitingForSecondOperand = false; // Matikan status waiting
  } else {
    // Jika tidak, angka akan ditambahkan (concatenated) ke angka yang sudah ada.
    // Ternary operator: Jika '0', ganti. Jika bukan '0', sambung.
    calculator.displayValue =
      displayValue === "0" ? digit : displayValue + digit;
  }
  updateDisplay();
}

// Menangani input desimal (.)
function inputDecimal(dot) {
  // UX FIX: Jika user menekan titik SETELAH operator,
  // otomatis ubah menjadi "0." agar valid secara matematika.
  if (calculator.waitingForSecondOperand === true) {
    calculator.displayValue = "0.";
    calculator.waitingForSecondOperand = false;
    updateDisplay();
    return;
  }

  // VALIDASI: Mencegah user memasukkan titik dua kali (contoh: 5..5)
  if (!calculator.displayValue.includes(dot)) {
    calculator.displayValue += dot;
    updateDisplay();
  }
}

// Menangani input operator (+, -, *, /)
function handleOperator(nextOperator) {
  const { firstOperand, displayValue, operator } = calculator;
  const inputValue = parseFloat(displayValue);

  // LOGIC GANTI OPERATOR:
  // Jika user sudah tekan operator, tapi berubah pikiran (misal tekan + lalu ganti -)
  if (operator && calculator.waitingForSecondOperand) {
    calculator.operator = nextOperator;
    return;
  }

  // Jika ini operator pertama, simpan angka layar ke 'firstOperand'
  if (firstOperand === null && !isNaN(inputValue)) {
    calculator.firstOperand = inputValue;
  }
  // Jika ini operator kedua (chaining calculation), hitung dulu hasil sebelumnya
  else if (operator) {
    const result = calculate(firstOperand, inputValue, operator);

    // Tampilkan hasil sementara & update firstOperand
    // toFixed(7) digunakan untuk mengatasi masalah presisi floating point JS
    calculator.displayValue = `${parseFloat(result.toFixed(7))}`;
    calculator.firstOperand = result;
  }

  // Set state agar kalkulator tahu kita siap menerima angka kedua
  calculator.waitingForSecondOperand = true;
  calculator.operator = nextOperator;

  updateDisplay();
}

// 4. CALCULATION ENGINE (RUMUS MATEMATIKA)
function calculate(firstOperand, secondOperand, operator) {
  if (operator === "+") return firstOperand + secondOperand;
  if (operator === "-") return firstOperand - secondOperand;
  if (operator === "*") return firstOperand * secondOperand;
  if (operator === "/") return firstOperand / secondOperand;
  if (operator === "√") return Math.sqrt(firstOperand);
  if (operator === "%") return firstOperand / 100;
  return secondOperand;
}

// 5. UTILITY FUNCTIONS

// Reset semua state ke kondisi awal (Tombol AC)
function resetCalculator() {
  calculator.displayValue = "0";
  calculator.firstOperand = null;
  calculator.waitingForSecondOperand = false;
  calculator.operator = null;

  updateDisplay();
  updateHistory(""); // Bersihkan layar history
}

// Eksekusi hasil akhir (Tombol =)
function handleEqual() {
  const { firstOperand, displayValue, operator } = calculator;
  const inputValue = parseFloat(displayValue);

  // Hanya hitung jika ada operator dan kita tidak sedang menunggu angka
  if (operator && !calculator.waitingForSecondOperand) {
    const result = calculate(firstOperand, inputValue, operator);

    // UPDATE HISTORY:
    // Tampilkan jejak perhitungan lengkap & aktifkan animasi (true)
    updateHistory(`${firstOperand} ${operator} ${inputValue} =`, true);

    calculator.displayValue = `${parseFloat(result.toFixed(7))}`;

    // Reset operator setelah hasil didapat
    calculator.firstOperand = null;
    calculator.operator = null;
    calculator.waitingForSecondOperand = false;
    updateDisplay();
  }
}

// 6. EVENT LISTENER (EVENT DELEGATION)
// Kita hanya pasang satu listener di parent element (.calculator-keys)
// untuk performa yang lebih baik daripada pasang di setiap tombol.
document
  .querySelector(".calculator-keys")
  .addEventListener("click", (event) => {
    const { target } = event;

    // Pastikan yang diklik adalah tombol (bukan sela-sela grid)
    if (!target.matches("button")) {
      return;
    }

    // Routing logika berdasarkan class tombol
    if (target.classList.contains("operator")) {
      handleOperator(target.value);
      return;
    }
    if (target.classList.contains("decimal")) {
      inputDecimal(target.value);
      return;
    }
    if (target.classList.contains("all-clear")) {
      resetCalculator();
      return;
    }
    if (target.classList.contains("equals-sign")) {
      handleEqual();
      return;
    }

    // Default: Input angka
    inputDigit(target.value);
  });
